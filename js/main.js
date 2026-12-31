'use strict';
/* Assemblage : navigation, actions, dialogues, glisser-déposer, démarrage. */

const VUES = { jour: ["Aujourd'hui", vueJour, 'aujourdhui'], planning: ['Planning', vuePlanning, 'planning'], matieres: ['Matières', vueMatieres, 'matieres'], lecons: ['Leçons', vueLecons, 'lecons'], qcm: ['QCM', vueQcm, 'qcm'], cartes: ['Cartes', vueCartes, 'cartes'], agent: ['Agent', vueAgent, 'agent'],
  erreurs: ["Carnet d'erreurs", vueErreurs, 'carnet-erreurs', 'cartes'], bilan: ['Bilan de la semaine', vueBilan, 'bilan', 'jour'] };      // le dernier champ : l'écran du menu dont celui-ci dépend
const ui = { vue: 'jour', semaine: auj(), seance: null, panneau: 'etapes', agentOnglet: 'discussion', brouillons: {}, attente: null, zen: false, recherche: '', filtre: '', filtreGenre: '', filtreErreur: '', semaineBilan: '', genreSeance: 'qcm', export: true, editionSeance: null, matiereRapide: '', dureeRapide: 0 };
let glisse = null, aRendre = false, dlg = null, ctlAttente = null;

/* ---------- Mémoire contextuelle & thème ---------- */
const PANNEAUX_OK = ['etapes', 'lecon', 'tester', 'notes', 'agent'], ONGLETS_AGENT_OK = ['discussion', 'perso', 'cours'], GENRES_FILTRE_OK = ['', 'definition', 'qcm', 'ouverte'];
function garderUI() {
  memoire.ecrire('ui', {
    vue: ui.vue, filtre: ui.filtre, filtreGenre: ui.filtreGenre, agentOnglet: ui.agentOnglet,
    panneau: ui.panneau, zen: !!ui.zen, genreSeance: ui.genreSeance, matiereQcm: ui.matiereQcm || '',
    matiereRapide: ui.matiereRapide, dureeRapide: ui.dureeRapide, lecon: lc?.lieu === 'lecons' ? { id: lc.id, retour: lc.retour } : null
  });
}
function restaurerUI() {
  const m = memoire.lire('ui'); if (!m || typeof m !== 'object') return;
  if (typeof m.filtre === 'string') ui.filtre = m.filtre;
  if (GENRES_FILTRE_OK.includes(m.filtreGenre)) ui.filtreGenre = m.filtreGenre;
  if (ONGLETS_AGENT_OK.includes(m.agentOnglet)) ui.agentOnglet = m.agentOnglet;
  if (PANNEAUX_OK.includes(m.panneau)) ui.panneau = m.panneau;
  if (typeof m.zen === 'boolean') ui.zen = m.zen;
  if (m.genreSeance in GENRES) ui.genreSeance = m.genreSeance;
  if (typeof m.matiereRapide === 'string') ui.matiereRapide = m.matiereRapide;
  if (typeof m.matiereQcm === 'string') ui.matiereQcm = m.matiereQcm;
  if (+m.dureeRapide >= 15 && +m.dureeRapide <= 240) ui.dureeRapide = +m.dureeRapide;
}
const themeEffectif = () => document.documentElement.dataset.theme === 'dark' ? 'sombre' : 'clair';
function appliquerTheme(pref, sauver = true) {
  if (sauver) memoire.ecrire('theme', pref);
  const sombre = pref === 'sombre';      // l'application s'ouvre claire, sauf choix contraire
  document.documentElement.dataset.theme = sombre ? 'dark' : 'light';
  const meta = $('#meta-theme'); if (meta) meta.content = sombre ? '#161513' : '#eae2d3';
  const b = $('#btn-theme');
  if (b) {
    b.innerHTML = `${ico(sombre ? 'soleil' : 'lune')}<span>${sombre ? 'Clair' : 'Sombre'}</span>`;
    const lbl = sombre ? 'Passer en mode clair' : 'Passer en mode sombre';
    b.setAttribute('aria-label', lbl); b.title = lbl;
  }
}

const majBadgesSauvegarde = () => {
  const txt = texteSauvegarde(), cl = `etat-save ${magasin.sauvegarde?.etat || 'pret'}`;
  $$('[data-save]').forEach(el => { el.className = cl; el.textContent = txt; });
};
magasin.surSauvegarde = majBadgesSauvegarde;

/* ---------- Rendu ---------- */
const saisieEnCours = () => { const e = document.activeElement; return e && $('#vue').contains(e) && e.matches('textarea,input:not([type=radio],[type=checkbox],[type=file]),select'); };
function rendre(force) {
  if (!force && (glisse || saisieEnCours())) { aRendre = true; return; }
  aRendre = false;
  const z = $('#vue'), defiles = Object.fromEntries($$('[data-defile]', z).map(e => [e.dataset.defile, e.scrollLeft]));
  const nomVolet = d => $('summary', d)?.textContent, volets = force ? [] : $$('details', z).filter(d => d.open).map(nomVolet);
  $('#bandeau').innerHTML = bandeau();
  if (magasin.mode === 'chargement' || (magasin.mode === 'db' && !magasin.pret() && !COLLECTIONS.some(c => S[c].size))) {
    z.innerHTML = magasin.lent || magasin.erreur ? `<section class="page"><div class="vide"><p>${magasin.erreur ? "Tes données ne sont pas joignables. Recharge l'application." : 'Connexion à ton espace plus longue que prévu. Vérifie ta connexion internet.'}</p></div></section>` : '<div class="charge" role="status" aria-label="Ouverture"><i></i><i></i><i></i></div>';
    return;
  }
  const html = VUES[ui.vue][1]();
  /* Un enregistrement en arrière-plan ne redessine ni la discussion ni l'écran QCM : les photos, la lecture et les choix cochés restent en place. */
  if (['agent', 'qcm'].includes(ui.vue) && z.dataset.vue === ui.vue && z.lu === html) { compterDues(); return $$('[data-fil]', z).forEach(e => peindreFil(e.dataset.fil)); }
  z.innerHTML = z.lu = html;
  z.dataset.vue = ui.vue;
  $$('[data-defile]', z).forEach(e => { if (defiles[e.dataset.defile]) e.scrollLeft = defiles[e.dataset.defile]; });
  $$('#rail [data-v]').forEach(b => b.dataset.v === (VUES[ui.vue][3] || ui.vue) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  compterDues();
  typo(z); $$('[data-fil]', z).forEach(e => peindreFil(e.dataset.fil)); if (quiz?.lieu === 'cartes') peindreQuiz(); if (lc?.lieu === 'lecons') peindreLecon(); peindreMinuteur(); battreChrono();
  /* Un enregistrement en arrière-plan ne referme pas ce que l'on est en train de lire. */
  if (volets.length) $$('details', z).forEach(d => { if (volets.includes(nomVolet(d))) d.open = true; });
}
const compterDues = () => { const n = cartesDues().length + erreursDues().length; $('#n-cartes').textContent = n > 99 ? '99+' : n || ''; };
function bandeau() {
  if (magasin.mode === 'demo') return `<div><span>Exemple avec des données fictives : rien n'est enregistré.</span>${bouton('quitterDemo', "Quitter l'exemple", { c: 'plein' })}</div>`;
  if (magasin.mode === 'local' && window.claude?.use) return "<div><span>Ton espace en ligne n'est pas joignable : ce que tu fais ici reste sur cet appareil.</span></div>";
  if (magasin.mode === 'db' && magasin.erreur) return "<div><span>Connexion perdue. Recharge l'application avant de continuer.</span></div>";
  if (magasin.mode === 'db' && !magasin.pret() && magasin.lent) return '<div><span>Synchronisation en attente : ces données peuvent être anciennes.</span></div>';
  return '';
}
let prevu = false;
magasin.surChange = quoi => {
  if (quoi === 'matieres' || quoi === 'etat') suivreMaitrise();
  if (['matieres', 'documents', 'etat'].includes(quoi)) rangerBientot();
  suivreSousous();
  if (quoi === 'chats') { $$('[data-fil]').forEach(e => peindreFil(e.dataset.fil)); if (ui.vue !== 'agent') return; const t = $('.col-chat .titre'); if (t && !!$('[data-a=viderFil]', t) !== !!tours('principal').length) { const b = $('[data-a=viderFil]', t); b ? b.remove() : t.insertAdjacentHTML('beforeend', bouton('viderFil', 'Nouvelle discussion', { d: { f: 'principal' } })); $('#vue').lu = vueAgent(); } return; }
  if (quoi === 'chapitres' && ui.vue === 'qcm') { suivreSousous(); return rendre(true); }
  /* L'écran de l'agent n'affiche rien de ces éléments : la discussion garde sa place. */
  if (ui.vue === 'agent' && ['cartes', 'erreurs', 'series', 'chapitres', 'seances', 'lecons'].includes(quoi)) { compterDues(); return $$('[data-fil]').forEach(e => peindreFil(e.dataset.fil)); }
  /* Une leçon ouverte se met à jour elle-même : la redessiner ferait perdre l'endroit où l'on lit. */
  if (quoi !== 'etat' && ui.vue === 'lecons' && lc?.lieu === 'lecons' && leconOuverte()) return;
  if (prevu) return; prevu = true;
  requestAnimationFrame(() => { prevu = false; rendre(); if (ui.seance && !S.seances.has(ui.seance) && magasin.pret()) { ui.seance = null; rendreSeance(); } });
};
function aller(v) {
  if (!VUES[v]) v = 'jour'; if (v === 'jour') cinq = 0;
  const change = v !== ui.vue; ui.vue = v; ui.editionSeance = null;
  if (change) { document.activeElement?.blur?.(); if (quiz?.lieu === 'cartes') { ctlCorrection?.abort(); quiz = null; } if (lc?.lieu === 'lecons') fermerLecon(); if (jeu) fermerJeu(); scrollTo(0, 0); }
  try { if (location.hash !== '#' + VUES[v][2]) history.replaceState(null, '', '#' + VUES[v][2]); } catch { /* cadre restreint */ }
  garderUI(); rendre(true);
}
const vueDuHash = () => Object.keys(VUES).find(k => '#' + VUES[k][2] === location.hash);

/* ---------- Messages ---------- */
const zToast = $('#toast'); let finToast;      // gardé en référence : il voyage entre la page et le dialogue ouvert
function toast(texte, action, f, visuel = '') {
  const z = zToast; clearTimeout(finToast);
  z.innerHTML = `${visuel}<span>${esc(texte)}</span>${action ? `<button type="button" class="b lien">${esc(action)}</button>` : ''}`; typo(z);
  const cible = dlg && $('#dlg').open ? $('#dlg') : document.body; if (z.parentElement !== cible) cible.append(z);
  z.hidden = false; z.onclick = () => { z.hidden = true; };
  if (action) $('button', z).onclick = () => { z.hidden = true; f(); };
  finToast = setTimeout(() => { z.hidden = true; }, action ? 9000 : 5000);
}

/* ---------- Dialogues ---------- */
function remplirDlg(html) { const z = $('#dlg'); document.body.append(zToast); z.innerHTML = html; if (!z.open) z.showModal(); if (!zToast.hidden) z.append(zToast); }
function ouvrir(nom, args = {}) {
  const d = D[nom], z = $('#dlg'); if (!d) return;
  if ((nom === 'seance' && args.id && !S.seances.has(args.id)) || (nom === 'bilan' && !S.seances.has(args.id))) return;
  dlg = { nom, args };
  z.className = d.large ? 'large' : '';
  remplirDlg(`<form method="dialog" novalidate><header><h2>${esc(d.titre(args))}</h2>${bouton('fermer', '', { i: 'fermer', c: 'rond', label: 'Fermer' })}</header><div class="corps-d">${d.corps(args)}</div>
    <footer>${d.suppr && args.id ? bouton('supprimer', 'Supprimer', { c: 'lien', i: 'suppr' }) : ''}<span></span>${d.plus?.(args) || ''}<button type="submit" class="b plein"><span>${d.valider?.(args) || 'Enregistrer'}</span></button></footer></form>`);
  typo(z);
  $('.corps-d', z).scrollTop = 0;
}
function fermer() { dlg = null; ctlAttente?.abort(); ctlAttente = null; const z = $('#dlg'); document.body.append(zToast); if (z.open) z.close(); z.innerHTML = ''; }
async function patienter(texte, travail) {
  const z = $('#dlg'), ctl = ctlAttente = new AbortController(), source = dlg;
  const valeurs = lireForm(); dlg = { nom: 'attente' }; z.className = '';
  remplirDlg(`<div class="attente">${visuelAttente()}<p>${esc(texte)}…</p>${bouton('fermer', 'Annuler')}</div>`);
  try { await travail(ctl.signal); }
  catch (e) {
    if (e?.code === 'cancelled' || ctl.signal.aborted) return;
    if (source && D[source.nom] && source.nom !== 'attente') { ouvrir(source.nom, source.args); remplirForm(valeurs); } else fermer();
    toast(e?.code === 'quota_exceeded' ? "L'espace est plein : supprime d'anciens cours, puis réessaie." : e?.code || !(e instanceof Error) ? messageIA(e) : e.message);
  } finally { if (ctlAttente === ctl) ctlAttente = null; }
}
const lireForm = () => { const f = $('#dlg form'); return f ? Object.fromEntries(new FormData(f)) : {}; };
function remplirForm(v) { const f = $('#dlg form'); if (!f || !v) return; for (const e of f.elements) { if (!e.name || e.type === 'file') continue; if (e.type === 'radio') e.checked = v[e.name] === e.value; else if (e.type === 'checkbox') e.checked = e.name in v; else if (e.name in v) e.value = v[e.name]; } }

/* ---------- Actions ---------- */
const A = {
  aller(d) { fermer(); if (d.v === ui.vue && lc?.lieu === 'lecons') fermerLecon(); if (d.v === ui.vue && jeu) { fermerJeu(); scrollTo(0, 0); } aller(d.v); }, ouvrir: ({ a, n, ...args }) => { if (n === 'bilan') sauverNotes.flush?.(); ouvrir(n, args); }, fermer,
  basculerTheme() { appliquerTheme(themeEffectif() === 'sombre' ? 'clair' : 'sombre'); },
  reinitFiltres() { ui.recherche = ''; ui.filtre = ''; ui.filtreGenre = ''; garderUI(); rendre(true); },
  editerRapide(d) { ui.editionSeance = d.id; rendre(true); $(`#edit-obj-${CSS.escape(d.id)}`)?.focus(); },
  annulerEdition() { ui.editionSeance = null; rendre(true); },
  reporterDemain(d) {
    const s = S.seances.get(d.id); if (!s || etatDe(s) === 'faite') return;
    const c0 = creneauDemain(s); if (!c0) return toast(`Pas de report possible : ton examen de ${nomMatiere(s.matiere)} arrive avant.`);
    const { date, debut } = c0, avant = { date: s.date, debut: s.debut };
    const c = chevauche({ ...s, date, debut });
    if (magasin.modifier('seances', s.id, { date, debut })) toast(`Reportée à demain, ${debut}.${c ? ` Elle chevauche ${nomMatiere(c.matiere)}.` : ''}`, 'Annuler', () => magasin.modifier('seances', s.id, avant));
  },
  demo() { chargerDemo(); }, quitterDemo() { location.hash = ''; location.reload(); },
  voirSemaine(d) { ui.semaine = d.d; aller('planning'); },
  semaine(d) { ui.semaine = +d.n ? plus(ui.semaine, +d.n) : auj(); rendre(true); },
  creerIci(d, el, ev) {
    if (d.date < auj()) return;
    const g = $('.grille'), r = el.getBoundingClientRect(), h0 = +g.dataset.h0, h1 = +g.dataset.h1, m = h0 * 60 + (ev.clientY - r.top) / r.height * (h1 - h0) * 60;
    ouvrir('seance', { date: d.date, debut: enHeure(borne(Math.floor(m / 30) * 30, 0, 1410)) });
  },
  replacer() {
    const { actions, perdues } = replacerManquees();
    if (!actions.length) return toast('Aucun créneau libre avant tes examens. Élargis tes disponibilités.');
    ouvrir('proposition', { titre: 'Replanifier les séances manquées', actions, note: perdues ? `${pluriel(perdues, 'séance ne trouve', 'séances ne trouvent')} pas de place avant l'examen.` : '' });
  },
  planLocal() { const r = 'refaire' in lireForm(), a = repartir(slotsPlan(r)); a.length ? ouvrir('proposition', { actions: [...vidage(r), ...a] }) : toast('Aucun créneau libre avant tes examens.'); },
  detecter() {
    if (!S.documents.size) return ouvrir('import');
    dlg = null;
    patienter('Ton agent parcourt tes documents', async signal => { const a = await detecterMatieres(signal); if (!a.length) { fermer(); return toast('Aucune matière trouvée dans tes documents.'); } ouvrir('proposition', { titre: 'Matières trouvées', actions: a }); });
  },
  supprimer() {
    const { nom, args: { id } } = dlg, c = D[nom].suppr, avant = [];
    const oter = (col, k) => { avant.push([col, k, S[col].get(k)]); magasin.effacer(col, k); };
    if (!magasin.peutEcrire()) return;
    if (c === 'matieres') { seances().filter(s => s.matiere === id && etatDe(s) === 'prevue').forEach(s => oter('seances', s.id)); for (const k of ['cartes', 'lecons', 'erreurs', 'chapitres']) [...S[k].values()].filter(x => x.matiere === id).forEach(x => { ecritures.get(x.id)?.abort(); oter(k, x.id); }); }
    const parts = S[c].get(id)?.parts; oter(c, id); fermer();
    let annule = false;
    if (c === 'documents') setTimeout(() => { if (!annule) magasin.effacerTexte(id, parts); }, 9500);
    toast({ matieres: 'Matière supprimée, avec ses séances à venir, ses leçons, ses QCM, ses cartes et ses erreurs.', chapitres: 'Chapitre supprimé, avec son résumé et ses scores.', seances: 'Séance supprimée.', cartes: 'Carte supprimée.', erreurs: 'Erreur retirée du carnet.', series: 'Série supprimée. Ses cartes sont conservées.', documents: 'Document supprimé.' }[c], 'Annuler', () => { annule = true; avant.forEach(([col, k, v]) => magasin.ecrire(col, k, v)); });
  },
  noterSujet(d) { const m = S.matieres.get(d.id), v = +d.v; magasin.modifier('matieres', d.id, { sujets: m.sujets.map((s, i) => i === +d.i ? { ...s, maitrise: s.maitrise === v ? v - 1 : v } : s) }); },
  async exporterICS() { enregistrerFichier('planning-pibble-study.ics', versICS()); },
  async sauvegarder() {
    const o = { app: 'pibble-study', version: 1, date: auj(), donnees: Object.fromEntries(COLLECTIONS.map(c => [c, Object.fromEntries(S[c])])), textes: {} };
    try { for (const id of S.documents.keys()) o.textes[id] = await magasin.lireTexte(id); } catch { return toast('Tes cours ne sont pas tous joignables. Réessaie.'); }
    enregistrerFichier(`pibble-study-${auj()}.json`, JSON.stringify(o));
  },
  /* agent */
  piste(d) { ui.agentOnglet = 'discussion'; aller('agent'); envoyer('principal', d.q); },
  envoyerPiste: d => envoyer(d.f, d.q), arreterFil: d => fil(d.f).enCours?.abort(),
  reessayerFil(d) { const t = tours(d.f), i = t.findLastIndex(m => m.role === 'user'); if (i < 0) return; const { content, photos } = t[i]; ecrireTours(d.f, t.slice(0, i)); envoyer(d.f, content, photos || []); },
  retirerJoint: d => retirerJoint(d.f, d.k), choisirPhotos, photoCours, repondreQcm, validerQcm: d => fixerReponse(d), suiteQcm, garderQcm,
  /* QCM par chapitre */
  matiereQcm(d) { ui.matiereQcm = d.m; garderUI(); rendre(true); }, ouvrirChapitre: d => ouvrirChapitre(d.id), quitterChapitre() { jeu = null; rendre(true); scrollTo(0, 0); },
  lancerJeu: d => lancerJeu(d.id, d.g || 'prof'), quitterJeu, refaireErreurs: d => refaireErreurs(d.id, d.g), ecrireStyle: d => ecrireStyle(d.id), lireAvecAgent: d => lireAvecAgent(d.m, d.id),
  ecrireFiche: d => ecrireFiches([d.id]), toutResumer: d => ecrireFiches(tousChapitres(d.m).filter(c => !c.fiche).map(c => c.id)), arreterFiches() { redaction?.ctl.abort(); },
  viderFil(d) { if (fil(d.f).enCours) return toast("Attends la fin de la réponse, ou arrête-la."); fil(d.f).erreur = ''; effacerFil(d.f); },
  examiner(d) { const m = tours(d.f)[d.i]; if (!m) return; const a = nettoyerActions(m.actions); a.length ? ouvrir('proposition', { actions: a, f: d.f, i: d.i }) : toast('Cette proposition est dépassée. Demandes-en une nouvelle.'); },
  refuser(d) { ecrireTours(d.f, tours(d.f).map((m, i) => i === +d.i ? { ...m, etat: 'refusee' } : m)); },
  ongletAgent(d) { ui.agentOnglet = d.o; garderUI(); rendre(true); },
  retirerFichier(d) { imports.splice(+d.i, 1)[0]?.ctl?.abort(); peindreImports(); },
  /* cartes */
  reviser(d) { const f = c => (!d.m || c.matiere === d.m) && (!d.g || genreDe(c) === d.g), l = (d.libre ? melanger(cartes(f)) : cartesDues(f)).slice(0, 40).map(c => c.id); if (!l.length) return; aller('cartes'); lancerQuiz(l, 'cartes', { titre: d.g ? GENRES[d.g].nom : d.m ? nomMatiere(d.m) : 'Révision' }); rendre(true); scrollTo(0, 0); },
  lancerSerie: d => lancerSerie(d.id, !!d.force), garderSerie() { const id = garderSerie(lireForm(), dlg.args); if (id) { fermer(); aller('cartes'); toast('Série enregistrée.'); } },
  refaireRatees() { lancerQuiz(quiz.res.filter(r => r.note !== 'acquis' && S.cartes.has(r.id)).map(r => r.id), quiz.lieu, { titre: 'À retravailler', parcours: quiz.parcours }); quiz.lieu === 'seance' ? peindrePanneau() : rendre(true); },
  tourner(d, el) { quiz.verso = !quiz.verso; quiz.revele = true; el.classList.toggle('tournee', quiz.verso); $('.recto', el).setAttribute('aria-hidden', quiz.verso); $('.verso', el).setAttribute('aria-hidden', !quiz.verso); $('.sous-flash').hidden = true; $('.apres-flash').hidden = false; },
  inverser() { quiz.inverse = !quiz.inverse; memoire.ecrire('inverse', quiz.inverse || null); peindreQuiz(); }, corriger, annulerCorrection() { ctlCorrection?.abort(); quiz.attente = false; peindreQuiz(); },
  genreSeance(d) { ui.genreSeance = d.g; garderUI(); peindrePanneau(); },
  finQuiz() { ctlCorrection?.abort(); const l = quiz?.lieu, p = quiz?.parcours, e = quiz?.erreurs; quiz = null; l === 'seance' ? peindrePanneau() : p ? lancerEtape(null) : e ? aller('erreurs') : rendre(true); },
  reveler() { quiz.revele = true; peindreQuiz(); }, validerChoix() { if (!coches(quiz.choix).length) return; quiz.revele = true; peindreQuiz(); },
  choisir(d, el) {
    if (!estMulti(carteEnCours())) { quiz.choix = +d.c; quiz.revele = true; return peindreQuiz(); }
    quiz.choix = basculerChoix(quiz.choix, +d.c); marquerChoix(el, quiz.choix, '[data-a=validerChoix]');
  },
  noter: d => repondre(d.v), suivante: () => repondre(estJuste(carteEnCours(), quiz.choix) ? 'acquis' : 'revoir'),
  /* carnet d'erreurs et bilan de la semaine */
  reprendreErreurs: d => reprendreErreurs({ matiere: d.m || '', lieu: d.lieu }), reprendreErreur: d => reprendreErreurs({ ids: [d.id] }), classerErreurs,
  basculerErreur(d) {
    const e = S.erreurs.get(d.id); if (!e) return; const fini = e.etat === 'corrigee';
    if (magasin.modifier('erreurs', e.id, fini ? { etat: 'active', corrigee: '', reussites: 0, due: auj(), maj: Date.now() } : { etat: 'corrigee', corrigee: auj(), variantes: [], maj: Date.now() })) { fermer(); toast(fini ? 'De retour dans ton carnet.' : `Erreur corrigée.${prime(PRIMES.erreur)}`, 'Annuler', () => magasin.ecrire('erreurs', e.id, e), fini ? '' : pibble('feter', 'fete')); }
  },
  importerRatees() {
    const l = cartesRatees(), ids = l.map(c => 'c-' + c.id); if (!l.every(c => capterCarte(c, 'revoir', '', ''))) return;
    ids.forEach(i => magasin.modifier('erreurs', i, { due: auj() }));
    toast(`${pluriel(ids.length, 'carte ajoutée', 'cartes ajoutées')} à ton carnet.`, 'Annuler', () => ids.forEach(i => magasin.effacer('erreurs', i)));
  },
  semaineBilan(d) { ui.semaineBilan = d.l; if (magasin.mode !== 'demo' && d.l === semaineRappel()) memoire.ecrire('bilan-vu', d.l); aller('bilan'); },
  demanderAvis: d => demanderAvis(d.l), annulerAvis() { avis?.ctl?.abort(); if (avis) Object.assign(avis, { ctl: null, flux: '' }); peindreAvis(); },
  /* Pibble et énergie du jour */
  caresser: () => caresser(), jouerPibble: () => jouerPibble(), nourrir: d => nourrir(d.k), parler: d => parler(d.champ),
  garderPibble() { if (reglerPibble(true)) toast('Pibble est avec toi. Touche-le pour aller le voir.', '', null, dessinPibble('fete')); }, masquerPibble: () => reglerPibble(false),
  reglerEnergie: d => reglerEnergie(d.v), cinqMinutes,
  /* parcours du jour */
  parcours: () => { quiz = null; lancerEtape(prochaineEtape()); },
  passerEtape(d) { if (majEtapeP(d.id, { etat: 'passee' })) toast('Étape passée.', 'Annuler', () => majEtapeP(d.id, { etat: 'a_faire' })); },
  nouveauParcours() { const p = composerParcours(); if (!p.length) return toast('Rien à proposer pour le moment.'); ecrireParcours(p); },
  /* leçons */
  ouvrirLecon: d => ouvrirLecon(d.id, d.lieu), nouvelleLecon: d => ouvrir('lecon', { matiere: d.m, sujet: d.s }),
  leconSeance() { const s = S.seances.get(ui.seance), id = s && creerLecon({ matiere: s.matiere, sujet: sujetSeance(s), blocage: s.bilan?.difficultes || '' }); if (id) ouvrirLecon(id, 'seance'); },
  quitterLecon() { const r = lc?.retour; fermerLecon(); aller(r || 'lecons'); scrollTo(0, 0); },
  etapeLecon: d => allerEtape(+d.k), choisirLecon: d => choisirReponse(+d.i), verifierLecon: verifierReponse, voirReponse() { lc.vu = true; lc.erreur = null; peindreLecon(); montrerSuite(); },
  jugerLecon(d) { const l = leconOuverte(); enregistrerRep(l, lc.k, { texte: lc.reponse.trim(), verdict: d.v, soi: true }); peindreLecon(); montrerSuite(); },
  completerLecon() { const l = leconOuverte(), r = l.etapes[lc.k].rep; lc.reponse = r.texte || ''; lc.rappel = r.manque || []; majEtape(l.id, lc.k, { rep: null }); peindreLecon(); $('#lecon-reponse')?.focus(); },
  passerLecon() { const l = leconOuverte(), r = l.etapes[lc.k].rep; if (r?.verdict === 'difficile') capterEtape(l, lc.k, r.texte, 'incomplet'); majEtape(lc.id, lc.k, { etat: 'a_revoir' }); allerEtape(lc.k + 1); }, reprendreLecon: reprendreEtape,
  aideLecon: d => demanderAide(d.g, !!d.refaire), annulerAide() { lc.ctl?.abort(); if (lc.attente === 'aide') lc.aide = null; Object.assign(lc, { attente: null, ctl: null, flux: '' }); peindreLecon(); },
  annulerLecon() { const l = leconOuverte(); ecritures.get(l.id)?.abort(); if (l.etapes.length) return; ecritures.delete(l.id); magasin.effacer('lecons', l.id); A.quitterApres(); },
  quitterApres() { const { lieu, retour } = lc; fermerLecon(); lieu === 'seance' ? peindrePanneau() : (aller(retour), rendre(true)); },
  suiteLecon: () => ecrireLecon(lc.id), finirIci() { majLecon(lc.id, { complet: true }); peindreLecon(); }, terminerLecon,
  refaireLecon() { const l = leconOuverte(); majLecon(l.id, { etat: 'en_cours', i: 0, cartes: [], etapes: l.etapes.map(e => ({ ...e, rep: null, etat: 'a_faire', essais: 0 })) }); allerEtape(0); },
  supprimerLecon(d) { const l = S.lecons.get(d.id); if (!l) return; ecritures.get(l.id)?.abort(); if (!magasin.effacer('lecons', l.id)) return; if (lc?.id === l.id) A.quitterApres(); toast('Leçon supprimée. Ses cartes sont conservées.', 'Annuler', () => magasin.ecrire('lecons', l.id, l)); },
  /* séance */
  demarrer(d) { fermer(); demarrerSeance(d.id); }, reprendre() { if (mn) demarrerSeance(mn.seanceId); },
  quitterSeance() { sauverNotes.flush?.(); const s = ui.seance; if (mn?.seanceId === s && msTravail() > 60000 && S.seances.get(s)?.etat !== 'faite') magasin.modifier('seances', s, { minutes: Math.round(msTravail() / 60000) }); if (mn && !mn.marche && !msTravail()) { mn = null; garderMn(); } ui.seance = null; quiz = null; rendreSeance(); rendre(true); },
  minuterie: basculer, cycle: d => regler(d.v), muet() { memoire.ecrire('muet', memoire.lire('muet') ? null : 1); peindreMinuteur(); },
  passerPause() { Object.assign(mn, { phase: 'travail', acc: 0, marche: false }); garderMn(); basculer(); },
  zen() { sauverNotes.flush?.(); ui.zen = !ui.zen; garderUI(); $('#seance')?.classList.toggle('zen', ui.zen); $('#btn-zen')?.setAttribute('aria-pressed', String(ui.zen)); const v = S.seances.get(ui.seance)?.notes || ''; const nz = $('#notes-zen'), ns = $('#notes-seance'); if (nz) nz.value = v; if (ns) ns.value = v; },
  panneau(d) { sauverNotes.flush?.(); ui.panneau = d.p; garderUI(); peindrePanneau(); },
  cocher(d) { const s = S.seances.get(ui.seance); magasin.modifier('seances', s.id, { etapes: s.etapes.map((e, i) => i === +d.i ? { ...e, fait: !e.fait } : e) }); peindrePanneau(); },
  etapesSimples() { magasin.modifier('seances', ui.seance, { etapes: etapesSimples(S.seances.get(ui.seance)) }); peindrePanneau(); },
  etapesAgent: () => dansPanneau('etapes', async (s, signal) => { magasin.modifier('seances', s.id, { etapes: await etapesAgent(s, signal) }); }),
  quizSeance() { const s = S.seances.get(ui.seance); lancerQuiz(cartesDues(c => c.matiere === s.matiere).slice(0, 20).map(c => c.id), 'seance'); peindrePanneau(); },
  quizAgent: () => dansPanneau('cartes', async (s, signal) => { const ids = ajouterCartes(await cartesAgent({ matieres: [s.matiere], sujet: s.sujet || s.objectif || '', nombre: 5, genres: [ui.genreSeance] }, signal)); if (ui.seance === s.id) lancerQuiz(ids, 'seance'); }),
  annulerAttente() { ctlPanneau?.abort(); }
};
let ctlPanneau = null;
async function dansPanneau(nom, f) {
  if (ui.attente) return toast('Ton agent termine déjà une demande.');
  const s = S.seances.get(ui.seance); if (!s || !magasin.peutEcrire()) return;
  ctlPanneau = new AbortController(); ui.attente = nom; peindrePanneau();
  try { await f(s, ctlPanneau.signal); } catch (e) { if (e?.code !== 'cancelled') toast(messageIA(e)); }
  ui.attente = null; ctlPanneau = null; if (['etapes', 'tester'].includes(ui.panneau)) peindrePanneau();
}
async function enregistrerFichier(filename, data) {
  const dl = window.claude?.use ? await claude.use('downloads').catch(() => null) : null;
  if (dl) {
    try { await dl.save({ filename, data }); toast(filename.endsWith('.ics') ? 'Fichier prêt. Ouvre-le pour ajouter tes séances à Calendrier.' : 'Copie enregistrée.'); }
    catch (e) { if (e.code !== 'declined') toast("Le fichier n'a pas pu être enregistré. Réessaie."); }
    return;
  }
  try {
    const mime = filename.endsWith('.ics') ? 'text/calendar;charset=utf-8' : 'application/json;charset=utf-8';
    const url = URL.createObjectURL(new Blob([data], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(filename.endsWith('.ics') ? 'Calendrier téléchargé.' : 'Copie téléchargée.');
  } catch { toast("Le fichier n'a pas pu être enregistré. Réessaie."); }
}

/* ---------- Validation des sauvegardes JSON ---------- */
const estObjet = x => !!x && typeof x === 'object' && !Array.isArray(x);
const NOMS_COLLECTIONS = { matieres: 'Matières', seances: 'Séances', lecons: 'Leçons', cartes: 'Cartes', erreurs: "Carnet d'erreurs", series: 'Séries', chapitres: 'Chapitres et QCM', documents: 'Documents', reglages: 'Réglages', chats: 'Discussions' };
const texteDe = (x, max = 5000) => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, max) : '';
const listeDe = (x, f = estObjet) => (Array.isArray(x) ? x : []).filter(f);
const nombreDe = (x, min, max, defaut) => x !== null && x !== '' && Number.isFinite(+x) ? borne(+x, min, max) : defaut;
const questionSaine = x => estObjet(x) && !!texteDe(x.q) && (x.type === 'qcm' ? listeDe(x.choix, y => texteDe(y)).length > 1 && !!reponsesSaines(x, x.choix.length) : !!texteDe(x.r));
/* Remet chaque élément dans la forme attendue par les écrans. Retourne null s'il est inutilisable. */
function normaliserEntree(c, v, id) {
  const o = { ...v };
  if (c === 'matieres') {
    Object.assign(o, { nom: texteDe(o.nom, 80) || 'Sans nom', examDate: dateValide(o.examDate) ? o.examDate : '', examHeure: heureValide(o.examHeure) ? enHeure(enMin(o.examHeure)) : '', lieu: texteDe(o.lieu, 80), teinte: Math.round(nombreDe(o.teinte, 0, 99, 0)), maitrise: nombreDe(o.maitrise, 0, 5, 0) });
    o.sujets = listeDe(o.sujets, s => estObjet(s) && texteDe(s.nom)).map(s => ({ ...s, nom: texteDe(s.nom, 120), maitrise: nombreDe(s.maitrise, 0, 5, 0) }));
  }
  if (c === 'seances') {
    if (!dateValide(o.date) || !heureValide(o.debut)) return null;
    Object.assign(o, { debut: enHeure(enMin(o.debut)), duree: Math.round(nombreDe(o.duree, 5, 600, dispos().duree)), matiere: texteDe(o.matiere), sujet: texteDe(o.sujet), objectif: texteDe(o.objectif), notes: texteDe(o.notes, 60000), etapes: listeDe(o.etapes, e => estObjet(e) && texteDe(e.titre)).map(e => ({ ...e, titre: texteDe(e.titre, 120), detail: texteDe(e.detail) })) });
    if ('minutes' in o) o.minutes = nombreDe(o.minutes, 0, 1440, o.duree);
    if ('bilan' in o && !estObjet(o.bilan)) delete o.bilan;
  }
  if (c === 'cartes') {
    Object.assign(o, { q: texteDe(o.q), r: texteDe(o.r), matiere: texteDe(o.matiere), sujet: texteDe(o.sujet), due: dateValide(o.due) ? o.due : auj(), boite: Math.round(nombreDe(o.boite, 0, INTERVALLES.length - 1, 0)), vues: nombreDe(o.vues, 0, 1e6, 0), ratees: nombreDe(o.ratees, 0, 1e6, 0) });
    if (!o.q) return null;
    if (o.type === 'qcm') { o.choix = listeDe(o.choix, x => texteDe(x)).map(x => texteDe(x)); const rep = o.choix.length > 1 && reponsesSaines(o, o.choix.length); if (!rep) return null; for (const k of ['bonne', 'bonnes', 'nb']) delete o[k]; Object.assign(o, rep); }
  }
  if (c === 'lecons') {
    Object.assign(o, { matiere: texteDe(o.matiere), sujet: texteDe(o.sujet, 240) || 'Leçon', objectif: texteDe(o.objectif), blocage: texteDe(o.blocage), fini: dateValide(o.fini) ? o.fini : '', etat: o.etat === 'terminee' ? 'terminee' : 'en_cours', complet: !!o.complet, i: Math.round(nombreDe(o.i, 0, 20, 0)), plan: listeDe(o.plan, x => typeof x === 'string'), sources: listeDe(o.sources, x => typeof x === 'string'),
      cartes: listeDe(o.cartes).map(x => normaliserEntree('cartes', x)).filter(x => x && x.type in GENRES),
      etapes: listeDe(o.etapes, e => estObjet(e) && texteDe(e.texte) && questionSaine(e.question)).map(e => ({ ...e, titre: texteDe(e.titre, 140) || 'Étape', texte: texteDe(e.texte, 6000), exemple: texteDe(e.exemple), ajout: texteDe(e.ajout), etat: ['compris', 'a_revoir'].includes(e.etat) ? e.etat : 'a_faire', essais: nombreDe(e.essais, 0, 99, 0), aides: aidesSaines(e.aides), rep: estObjet(e.rep) && e.rep.verdict in VERDICTS ? { ...e.rep, ...('manque' in e.rep ? { manque: listeDe(e.rep.manque, x => typeof x === 'string') } : {}) } : null })) });
  }
  if (c === 'erreurs') {
    if (!texteDe(o.q)) return null;
    if (o.type === 'qcm' ? !questionSaine(o) : o.type !== 'definition') o.type = 'ouverte';
    Object.assign(o, { q: texteDe(o.q), r: texteDe(o.r), donne: texteDe(o.donne), pourquoi: texteDe(o.pourquoi), matiere: texteDe(o.matiere), sujet: texteDe(o.sujet, 240), cause: causeSaine(texteDe(o.cause)), etat: o.etat === 'corrigee' ? 'corrigee' : 'active', due: dateValide(o.due) ? o.due : auj(), corrigee: dateValide(o.corrigee) ? o.corrigee : '', fois: nombreDe(o.fois, 1, 999, 1), reussites: nombreDe(o.reussites, 0, REUSSITES, 0), variantes: listeDe(o.variantes, questionSaine).slice(0, 4) });
    if ('derniere' in o && !(estObjet(o.derniere) && typeof o.derniere.q === 'string')) delete o.derniere;
  }
  if (c === 'series') Object.assign(o, { nom: texteDe(o.nom, 60) || 'Série', nombre: Math.round(nombreDe(o.nombre, 1, 100, 10)), matieres: listeDe(o.matieres, x => typeof x === 'string'), genres: listeDe(o.genres, x => x in GENRES), resultats: listeDe(o.resultats, r => estObjet(r) && r.total > 0 && r.ok >= 0) });
  if (c === 'chapitres') return chapitreSain(o);
  if (c === 'documents') Object.assign(o, { titre: texteDe(o.titre, 120) || 'Document', type: o.type in TYPES_DOC ? o.type : Object.keys(TYPES_DOC)[0], matiere: texteDe(o.matiere), taille: nombreDe(o.taille, 0, 1e9, 0), parts: Math.round(nombreDe(o.parts, 0, 1000, 0)) });
  if (c === 'chats') o.tours = listeDe(o.tours, t => estObjet(t) && typeof t.content === 'string').map(({ qcm, photos, ...t }) => { const q = qcmSain(qcm), p = listeDe(photos, x => estObjet(x) && /^[\w-]{1,60}$/.test(x.k)).slice(0, 10).map(x => ({ k: x.k, ...(/^[\w-]{1,60}$/.test(x.id) ? { id: x.id } : {}) })); return { ...t, ...('actions' in t && !Array.isArray(t.actions) ? { actions: null } : {}), ...(q ? { qcm: q } : {}), ...(p.length ? { photos: p } : {}) }; });
  if (c === 'reglages' && id === 'dispos') {
    if (!estObjet(o.jours)) return null;
    o.jours = Object.fromEntries(Object.entries(o.jours).map(([j, l]) => [j, listeDe(l, p => Array.isArray(p) && heureValide(p[0]) && heureValide(p[1]))]));
    const d = dispos(); Object.assign(o, { duree: nombreDe(o.duree, 15, 240, d.duree), pause: nombreDe(o.pause, 0, 120, d.pause), maxJour: nombreDe(o.maxJour, 15, 1440, d.maxJour) });
  }
  if (c === 'reglages' && id === 'parcours') o.etapes = listeDe(o.etapes, e => estObjet(e) && ['erreurs', 'cartes', 'lecon', 'exercice'].includes(e.type) && texteDe(e.id)).map(e => ({ ...e, matiere: texteDe(e.matiere), sujet: texteDe(e.sujet), etat: ['faite', 'passee'].includes(e.etat) ? e.etat : 'a_faire' }));
  if (c === 'reglages' && id === 'temps') o.jours = Object.fromEntries(Object.entries(estObjet(o.jours) ? o.jours : {}).filter(([j, l]) => dateValide(j) && estObjet(l)).map(([j, l]) => [j, Object.fromEntries(Object.entries(l).filter(([, n]) => n > 0 && n <= 1440).map(([m, n]) => [m, +n]))]));
  if (c === 'reglages' && id === 'suivi') {
    const parJour = (x, f) => Object.fromEntries(Object.entries(estObjet(x) ? x : {}).filter(([j, l]) => dateValide(j) && estObjet(l)).map(([j, l]) => [j, Object.fromEntries(Object.entries(l).map(([m, y]) => [m, f(y)]).filter(([, y]) => y))]));
    o.cartes = parJour(o.cartes, y => estObjet(y) && y.n > 0 && y.ok >= 0 ? { n: +y.n, ok: Math.min(+y.ok, +y.n) } : null);
    o.maitrise = parJour(o.maitrise, y => Array.isArray(y) ? listeDe(y, s => estObjet(s) && texteDe(s.n)).map(s => ({ n: texteDe(s.n, 120), v: Math.round(nombreDe(s.v, 0, 5, 0)) })) : null);
  }
  if (c === 'reglages' && id === 'annales') o.matieres = Object.fromEntries(Object.entries(estObjet(o.matieres) ? o.matieres : {}).filter(([, x]) => estObjet(x)).map(([m, x]) => [m, { sig: texteDe(x.sig, 4000), docs: listeDe(x.docs, d => estObjet(d) && typeof d.id === 'string').map(d => ({ id: d.id, corrige: texteDe(d.corrige, 60), total: nombreDe(d.total, 0, 999, 0), autres: nombreDe(d.autres, 0, 999, 0), manque: nombreDe(d.manque, 0, 999, 0), ...(d.agent ? { agent: true } : {}) })) }]));
  if (c === 'reglages' && id === 'bilans') o.semaines = Object.fromEntries(Object.entries(estObjet(o.semaines) ? o.semaines : {}).filter(([j, a]) => dateValide(j) && estObjet(a) && texteDe(a.texte)).map(([j, a]) => [j, { texte: texteDe(a.texte), date: dateValide(a.date) ? a.date : '' }]));
  if (c === 'reglages' && id === 'pibble') Object.assign(o, { actif: o.actif === true, roles: Object.fromEntries(Object.keys(ROLES).map(k => [k, o.roles?.[k] !== false])) });
  if (c === 'reglages' && id === 'niche') {
    const nombres = (x, garder, max) => Object.fromEntries(Object.entries(estObjet(x) ? x : {}).filter(([k, n]) => garder(k) && n > 0 && n <= max).map(([k, n]) => [k, +n]));
    Object.assign(o, { gains: nombres(o.gains, k => /^[stlepq]-.{1,90}$/.test(k), 1e4), depense: nombreDe(o.depense, 0, 1e7, 0), mange: nombres(o.mange, k => Object.hasOwn(ALIMENTS, k), 1e6), ventre: { v: nombreDe(o.ventre?.v, 0, 100, 0), t: nombreDe(o.ventre?.t, 0, Date.now(), 0) } });
  }
  if (c === 'reglages' && id === 'jour') { if (!dateValide(o.date)) return null; Object.assign(o, { energie: Object.hasOwn(ENERGIES, o.energie) ? o.energie : '', difficile: ['petite', 'repos'].includes(o.difficile) ? o.difficile : '', difficiles: listeDe(o.difficiles, dateValide) }); }
  if (c === 'reglages' && id === 'agent') for (const k of ['nom', 'consignes']) if (k in o) o[k] = texteDe(o[k], 60000);
  return o;
}
const aidesSaines = a => { const o = {}; for (const g of ['simple', 'exemple', 'bases']) if (estObjet(a) && texteDe(a[g])) o[g] = texteDe(a[g]); const s = estObjet(a?.schema) ? schemaRecu({ ...a.schema, lignes: listeDe(a.schema.lignes).map(l => l.c) }) : null; if (s) o.schema = s; return o; };
const APPS_CONNUES = ['pibble-study', 'etude'];      // « etude » : copies faites sous l'ancien nom
function analyserSauvegarde(raw) {
  const o = JSON.parse(raw);
  if (!estObjet(o) || !APPS_CONNUES.includes(o.app) || !estObjet(o.donnees)) throw new Error('Format invalide');
  if (o.textes != null && !estObjet(o.textes)) throw new Error('Textes invalides');
  const donnees = {}, textes = {}, resume = [];
  let total = 0, remplaces = 0, ignores = 0;
  for (const c of COLLECTIONS) {
    const src = o.donnees[c];
    if (src != null && !estObjet(src)) throw new Error(`Collection invalide : ${c}`);
    donnees[c] = {};
    let n = 0, r = 0;
    for (const [id, v] of Object.entries(src || {})) {
      const propre = /^[\w-]+$/.test(id) && estObjet(v) ? normaliserEntree(c, v, id) : null;
      if (!propre) { ignores++; continue; }
      donnees[c][id] = propre;
      n++; if (S[c].has(id)) r++;
    }
    if (n) { resume.push({ c, label: NOMS_COLLECTIONS[c] || c, total: n, remplaces: r }); total += n; remplaces += r; }
  }
  let textesNb = 0;
  for (const [id, t] of Object.entries(o.textes || {})) {
    if (/^[\w-]+$/.test(id) && typeof t === 'string') { textes[id] = t; textesNb++; }
  }
  if (!total && !textesNb) throw new Error('Sauvegarde vide');
  return { date: typeof o.date === 'string' ? o.date : '', resume, total, remplaces, ignores, donnees, textes, textesNb };
}

/* ---------- Saisies ---------- */
const sauverNotes = attendre((id, v) => magasin.modifier('seances', id, { notes: v.slice(0, 40000) }), 700);
const sauverAgent = attendre(() => { const f = $('#f-agent'); if (f) enregistrerAgent(f); }, 700);
function enregistrerAgent(f) { const v = Object.fromEntries(new FormData(f)); magasin.ecrire('reglages', 'agent', { ...agent(), nom: v.nom.trim() || 'Mon agent', consignes: v.consignes.slice(0, 60000), ton: v.ton, longueur: v.longueur, chercher: 'chercher' in v }); }
const SAISIES = {
  notes(e) {
    const autre = e.id === 'notes-zen' ? $('#notes-seance') : $('#notes-zen');
    if (autre) autre.value = e.value;
    if (magasin.mode !== 'demo') magasin.majSauvegarde('en_cours');
    sauverNotes(ui.seance, e.value);
  },
  reglerAgent() { if (magasin.mode !== 'demo') magasin.majSauvegarde('en_cours'); sauverAgent(); },
  recherche(e) { ui.recherche = e.value; $('#liste-cartes').innerHTML = listeCartes(cartesFiltrees()); },
  reponse(e) { quiz.texte = e.value; },
  reponseLecon(e) { lc.reponse = e.value; memoire.ecrire('brouillon-lecon', { id: lc.id, k: lc.k, texte: e.value }); }
};
const CHANGES = {
  reglerAgent: () => { sauverAgent(); sauverAgent.flush(); },
  filtre(e) { ui.filtre = e.value; garderUI(); e.blur(); rendre(true); },
  filtreErreur(e) { ui.filtreErreur = e.value; e.blur(); rendre(true); }, sujetsErreur(e) { $('#x-sujets').innerHTML = listeSujets('x-liste', e.value); $('#x-sujet').value = ''; },
  filtreGenre(e) { ui.filtreGenre = e.value; garderUI(); e.blur(); rendre(true); },
  compte() { const z = $('#compte-serie'); if (z) { z.textContent = texteCompte(serieDuForm(lireForm())); typo(z); } },
  genreCarte(e) { const v = lireForm(), a = { ...dlg.args, genre: e.value }; ouvrir('carte', a); remplirForm({ bonne: '0', ...v }); $(`#dlg [name=genre][value=${e.value}]`).focus(); },
  matQcm(e) { const v = lireForm(); ouvrir('qcm', { ...dlg.args, matiere: e.value }); remplirForm({ nombre: v.nombre, niveau: v.niveau }); $('#q-mat').focus(); },
  matLecon(e) { const v = lireForm(); ouvrir('lecon', { matiere: e.value }); remplirForm({ blocage: v.blocage, autre: v.autre }); $('#l-mat').focus(); },
  modeDifficile(e) { ouvrir('difficile', { mode: e.value }); $(`#dlg [name=mode][value=${e.value}]`).focus(); },
  majEtapeP() { const v = lireForm(), type = v.type; ouvrir('etapeParcours', { ...dlg.args, type, matiere: v.matiere }); $(`#dlg [name=type][value=${type}]`).focus(); },
  carteLecon(e) { const i = +e.dataset.i; lc.cartesNon = lc.cartesNon.filter(x => x !== i); if (!e.checked) lc.cartesNon.push(i); }, maitriseLecon(e) { lc.maitrise = +e.value; }, sujetLecon(e) { lc.ajouterSujet = e.checked; },
  activerDoc: e => magasin.modifier('documents', e.dataset.id, { actif: e.checked }),
  majSujets(e) { $('#s-sujets').innerHTML = listeSujets('s-liste', e.value); $('#s-sujet').value = ''; },
  fichiers(e) { ajouterFichiers(e.files); e.value = ''; }, importType(e) { imports[e.dataset.i].type = e.value; peindreImports(); }, importMat(e) { imports[e.dataset.i].matiere = e.value; },
  async restaurer(e) {
    const f = e.files[0]; e.value = ''; if (!f || !magasin.peutEcrire()) return;
    try {
      const analyse = analyserSauvegarde(await f.text());
      ouvrir('restaurer', { nom: f.name, ...analyse });
    } catch { toast("Ce fichier n'est pas une sauvegarde valide de cette application."); }
  }
};
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled || glisse?.actif) return;
  if (el.dataset.a === 'creerIci' && ev.target.closest('.blocs')) return;
  A[el.dataset.a]?.({ ...el.dataset }, el, ev);
});
document.addEventListener('input', ev => { const e = ev.target; if (e.matches('.compo textarea')) { ui.brouillons[e.closest('.compo').dataset.f] = e.value; grandir(e); } if (e.dataset.i in SAISIES) SAISIES[e.dataset.i](e); });
document.addEventListener('change', ev => { const e = ev.target; if (e.dataset.c in CHANGES) CHANGES[e.dataset.c](e); });
document.addEventListener('focusout', () => setTimeout(() => { if (aRendre && !saisieEnCours()) rendre(); }, 150));
const grandir = e => { e.style.height = 'auto'; e.style.height = Math.min(180, e.scrollHeight) + 'px'; };
document.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = ev.target;
  if (f.matches('.ajout-rapide')) {
    const v = Object.fromEntries(new FormData(f)), obj = (v.objectif || '').trim();
    if (!obj) { $('#ajout-rapide-obj', f)?.focus(); return; }
    if (!S.matieres.has(v.matiere)) { toast('Ajoute d’abord une matière.'); return; }
    const duree = +v.duree || dispos().duree, date = auj(), debut = prochaineHeure(date), id = nouvelId();
    const s = { date, debut, duree, matiere: v.matiere, sujet: '', objectif: obj.slice(0, 240), etat: 'prevue', etapes: [], notes: '' };
    const c = chevauche(s);
    ui.matiereRapide = v.matiere; ui.dureeRapide = duree; garderUI();
    if (magasin.ecrire('seances', id, s)) {
      toast(`Séance ajoutée aujourd'hui à ${debut}.${c ? ` Elle chevauche ${nomMatiere(c.matiere)}.` : ''}`, 'Annuler', () => magasin.effacer('seances', id));
      rendre(true); $('#ajout-rapide-obj')?.focus();
    }
    return;
  }
  if (f.matches('.seance-edit')) {
    const id = f.dataset.id, avant = S.seances.get(id); if (!avant) return;
    const v = Object.fromEntries(new FormData(f)), objectif = (v.objectif || '').trim().slice(0, 240), duree = +v.duree || avant.duree;
    ui.editionSeance = null;
    if (objectif !== avant.objectif || duree !== avant.duree) {
      if (magasin.modifier('seances', id, { objectif, duree })) toast('Séance modifiée.', 'Annuler', () => magasin.ecrire('seances', id, avant));
    }
    rendre(true); return;
  }
  if (f.matches('.compo')) {
    const t = $('textarea', f), cle = f.dataset.f; if (!(t.value.trim() || joints[cle]?.length) || !peutEnvoyer(cle)) return;
    const v = t.value; t.value = ''; ui.brouillons[cle] = ''; grandir(t); envoyer(cle, v); return;
  }
  if (f.closest('#dlg') && dlg && D[dlg.nom]) {
    const mauvais = [...f.elements].find(e => e.willValidate && !e.checkValidity());
    if (mauvais) { toast(mauvais.type === 'radio' ? 'Choisis ton niveau de maîtrise.' : 'Complète le champ indiqué.'); mauvais.focus(); return; }
    if (!$('.b', zToast)) zToast.hidden = true;      // une remarque sur la saisie précédente n'a plus lieu d'être
    const r = D[dlg.nom].envoi(lireForm(), dlg.args);
    if (r && r !== 'garder') fermer();
  }
});
const estChampTexte = el => !!el && (el.matches('input, textarea, select') || el.isContentEditable);
document.addEventListener('keydown', ev => {
  if (ev.isComposing) return;
  if (ev.key === 'Enter' && !ev.shiftKey && ev.target.matches('.compo textarea') && matchMedia('(pointer:fine)').matches) { ev.preventDefault(); ev.target.form.requestSubmit(); return; }
  if (ev.key === 'Escape') {
    if ($('#dlg').open) return;
    if (ui.editionSeance) { ev.preventDefault(); A.annulerEdition(); return; }
    if (ui.seance) {
      ev.preventDefault();
      if (estChampTexte(ev.target)) return ev.target.blur();      // Échap sort d'abord du champ, sans rien perdre
      if (quiz?.lieu === 'seance' && quiz.texte.trim() && !quiz.revele) return toast('Ta réponse est en cours. Touche « Quitter » pour sortir quand même.');
      A.quitterSeance(); return;
    }
    return;
  }
  if (ev.ctrlKey || ev.metaKey || ev.altKey || estChampTexte(ev.target) || $('#dlg').open) return;
  if (ev.key === ' ' && !ev.target.closest('button, a, [role=button], summary, [tabindex="0"]')) {
    if (mn && S.seances.has(mn.seanceId) && (ui.seance || (quiz?.lieu !== 'cartes' && !lc))) { ev.preventDefault(); basculer(); }
    return;
  }
  if (ui.seance) return;
  if (ev.key === 'n' || ev.key === 'N') {
    ev.preventDefault();
    if (ui.vue === 'cartes') ouvrir('carte');
    else if (ui.vue === 'erreurs') ouvrir('erreur');
    else if (ui.vue === 'matieres') ouvrir('matiere');
    else if (ui.vue === 'lecons') { if (!lc) ouvrir('lecon'); }
    else if (ui.vue === 'jour' && $('#ajout-rapide-obj')) $('#ajout-rapide-obj').focus();
    else ouvrir('seance', { date: ui.vue === 'planning' ? (ui.semaine < auj() && lundi(ui.semaine) === lundi(auj()) ? auj() : ui.semaine) : auj() });
    return;
  }
  if (ev.key === '/') {
    ev.preventDefault();
    if (!S.cartes.size) return toast('Aucune carte à rechercher.');
    if (ui.vue !== 'cartes') aller('cartes');
    $('#recherche-carte')?.focus();
  }
});
$('#dlg').addEventListener('cancel', ev => { ev.preventDefault(); fermer(); });
$('#dlg').addEventListener('pointerdown', ev => { if (ev.target === ev.currentTarget && dlg?.nom !== 'attente' && ['seance', 'matiere'].includes(dlg?.nom) && !Object.values(lireForm()).some(Boolean)) fermer(); });
document.addEventListener('dragover', ev => { if (ev.dataTransfer?.types.includes('Files')) ev.preventDefault(); });
document.addEventListener('drop', ev => { if (!ev.dataTransfer?.files.length) return; ev.preventDefault(); const l = ev.dataTransfer.files, z = !dlg && ev.target.closest?.('[data-fil]'); if (z && ia.images && [...l].every(estImage)) return joindrePhotos(z.dataset.fil, l); if (dlg?.nom !== 'import') ouvrir('import'); ajouterFichiers(l); });

/* ---------- Déplacer une séance : appui long au doigt, glisser direct à la souris ou au trackpad ---------- */
document.addEventListener('pointerdown', ev => {
  const el = ev.target.closest('[data-glisse]'); if (!el || ev.button || S.seances.get(el.dataset.glisse)?.etat === 'faite') return;
  const g = { el, id: el.dataset.glisse, x: ev.clientX, y: ev.clientY, dy: ev.clientY - el.getBoundingClientRect().top, actif: false, tactile: ev.pointerType !== 'mouse', pid: ev.pointerId };
  if (g.tactile) g.t = setTimeout(() => activer(g), 320);
  glisse = g;
});
function activer(g) { if (glisse !== g) return; g.actif = true; g.el.classList.add('leve'); navigator.vibrate?.(10); }
document.addEventListener('pointermove', ev => {
  const g = glisse; if (!g || ev.pointerId !== g.pid) return;
  const loin = Math.hypot(ev.clientX - g.x, ev.clientY - g.y) > 6;
  if (!g.actif) { if (!loin) return; if (g.tactile) { clearTimeout(g.t); glisse = null; return; } activer(g); }
  const p = document.elementsFromPoint(ev.clientX, ev.clientY).find(e => e.matches?.('.piste'));
  if (!p || p.dataset.date < auj()) return;
  if (g.cible && g.cible !== p) g.cible.classList.remove('cible');
  g.cible = p; p.classList.add('cible');
  const gr = $('.grille'), h0 = +gr.dataset.h0, h1 = +gr.dataset.h1, r = p.getBoundingClientRect(), s = S.seances.get(g.id);
  const m = borne(Math.round((h0 * 60 + (ev.clientY - g.dy - r.top) / r.height * (h1 - h0) * 60) / 15) * 15, h0 * 60, h1 * 60 - s.duree);
  g.date = p.dataset.date; g.debut = enHeure(m);
  if (g.el.parentElement !== p) p.append(g.el);
  g.el.style.top = (m - h0 * 60) / ((h1 - h0) * 60) * 100 + '%'; g.el.dataset.heure = g.debut;
});
document.addEventListener('touchmove', ev => { if (glisse?.actif) ev.preventDefault(); }, { passive: false });
function lacher(ev) {
  const g = glisse; if (!g || ev.pointerId !== g.pid) return; clearTimeout(g.t);
  g.cible?.classList.remove('cible');
  if (!g.actif) { glisse = null; if (aRendre) rendre(); return; }
  setTimeout(() => {
    glisse = null; const s = S.seances.get(g.id);
    if (ev.type === 'pointerup' && s && g.date && (g.date !== s.date || g.debut !== s.debut)) {
      const { date, debut } = s, c = chevauche({ ...s, date: g.date, debut: g.debut });
      if (magasin.modifier('seances', g.id, { date: g.date, debut: g.debut })) toast(`Déplacée au ${fCourt(g.date)}, ${g.debut}.${c ? ` Elle chevauche ${nomMatiere(c.matiere)}.` : ''}`, 'Annuler', () => magasin.modifier('seances', g.id, { date, debut }));
    }
    rendre(true);
  }, 0);
}
document.addEventListener('pointerup', lacher); document.addEventListener('pointercancel', lacher);
document.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-glisse]')) ev.preventDefault(); });

/* ---------- Exemple : données fictives, en mémoire seulement ---------- */
function chargerDemo() {
  magasin.mode = 'demo'; mn = null; for (const c of COLLECTIONS) S[c] = new Map();
  const M = [['bio', 'Biologie cellulaire', 9, '09:00', 'Salle B-204', 4, 24, ['Membrane et transport', 'Respiration cellulaire', 'Cycle cellulaire', 'Expression des gènes'], [4, 2, 3, 1]], ['stat', 'Statistiques', 14, '13:30', 'Gymnase', 5, 30, ['Probabilités conditionnelles', 'Lois usuelles', "Intervalles de confiance", "Tests d'hypothèse"], [3, 3, 1, 0]], ['hist', 'Histoire contemporaine', 17, '09:00', 'Amphi 3', 2, 14, ['Guerre froide', 'Décolonisation', 'Construction européenne'], [4, 3, 2]], ['chi', 'Chimie organique', 23, '14:00', 'Salle A-110', 4, 28, ['Nomenclature', 'Stéréochimie', 'Substitutions et éliminations', 'Spectroscopie'], [5, 2, 1, 0]]];
  M.forEach(([id, nom, j, h, lieu, diff, o, su, ma], i) => S.matieres.set(id, { id, nom, examDate: plus(auj(), j), examHeure: h, lieu, difficulte: diff, objectifH: o, teinte: i, maitrise: 0, sujets: su.map((n, k) => ({ nom: n, maitrise: ma[k] })) }));
  S.reglages.set('pibble', { id: 'pibble', actif: true, roles: Object.fromEntries(Object.keys(ROLES).map(k => [k, true])) });
  S.reglages.set('niche', { id: 'niche', gains: {}, depense: 380, mange: { croquettes: 9, pomme: 6, crepes: 5, tarte: 1 }, ventre: { v: 40, t: Date.now() } });
  S.reglages.set('dispos', { id: 'dispos', ...DISPOS_DEFAUT, jours: { ...DISPOS_DEFAUT.jours, 5: [['16:00', '19:00']] } });
  S.reglages.set('agent', { id: 'agent', ...AGENT_DEFAUT, nom: 'Mentor', consignes: "Tu es mon tuteur. Fais-moi d'abord rappeler ce que je sais, puis corrige. Termine chaque explication par une question d'examen possible." });
  const passees = [[-6, 'bio', 75], [-5, 'stat', 60], [-5, 'chi', 45], [-4, 'bio', 50], [-3, 'hist', 60], [-2, 'stat', 95], [-2, 'chi', 60], [-1, 'bio', 60]];
  passees.forEach(([j, m, min], i) => { const su = S.matieres.get(m).sujets[i % 3].nom; S.seances.set('p' + i, { id: 'p' + i, date: plus(auj(), j), debut: i === 2 || i === 6 ? '19:30' : '18:00', duree: 60, matiere: m, sujet: su, objectif: 'Comprendre et résumer : ' + su, etat: 'faite', minutes: min, etapes: [], notes: '', bilan: { maitrise: 3, difficultes: '' } }); });
  S.seances.set('r1', { id: 'r1', date: plus(auj(), -1), debut: '19:15', duree: 60, matiere: 'hist', sujet: 'Décolonisation', objectif: 'Chronologie de la décolonisation en Afrique', etat: 'prevue', etapes: [], notes: '' });
  repartir(creneaux(auj(), plus(auj(), 22))).forEach((a, i) => S.seances.set('f' + i, { id: 'f' + i, date: a.date, debut: a.debut, duree: a.duree, matiere: a.matiere, sujet: a.sujet, objectif: a.objectif, etat: 'prevue', etapes: [], notes: '' }));
  const C = [['definition', 'bio', 'Membrane et transport', 'Osmose', "Déplacement net de l'eau à travers une membrane semi-perméable, du milieu le moins concentré vers le plus concentré en solutés."], ['definition', 'stat', "Tests d'hypothèse", 'Valeur p', "Probabilité d'obtenir un résultat au moins aussi extrême que celui observé, si l'hypothèse nulle est vraie."], ['definition', 'chi', 'Stéréochimie', 'Énantiomères', "Deux molécules images l'une de l'autre dans un miroir, mais non superposables."], ['definition', 'hist', 'Guerre froide', 'Endiguement', "Politique américaine lancée en 1947 pour contenir l'expansion du communisme."],
    ['qcm', 'bio', 'Respiration cellulaire', 'Où se déroule le cycle de Krebs ?', 'La glycolyse a lieu dans le cytosol, puis le pyruvate entre dans la matrice mitochondriale.', ['Dans le cytosol', 'Dans la matrice mitochondriale', 'Sur la membrane externe', 'Dans le noyau'], 1], ['qcm', 'hist', 'Guerre froide', 'En quelle année a lieu la crise des missiles de Cuba ?', 'Elle dure treize jours, en octobre 1962.', ['1956', '1959', '1962', '1968'], 2], ['qcm', 'chi', 'Stéréochimie', 'Combien de stéréoisomères au maximum pour 3 carbones asymétriques ?', '2³ = 8, moins les éventuelles formes méso.', ['3', '6', '8', '9'], 2],
    ['ouverte', 'bio', 'Membrane et transport', 'Compare le transport passif et le transport actif.', "Le transport passif suit le gradient de concentration, sans énergie (diffusion, osmose). Le transport actif va contre le gradient et consomme de l'ATP (pompe Na⁺/K⁺)."], ['ouverte', 'stat', 'Probabilités conditionnelles', 'Énonce la formule de Bayes et explique à quoi elle sert.', "P(A|B) = P(B|A) × P(A) / P(B), avec P(B) > 0. Elle met à jour la probabilité d'une hypothèse à partir d'une observation."]];
  C.forEach(([type, m, su, q, r, choix, bonne], i) => S.cartes.set('c' + i, { id: 'c' + i, type, matiere: m, sujet: su, q, r, ...(choix ? { choix, bonne } : {}), boite: i % 3, due: i % 4 === 3 ? plus(auj(), 2) : auj(), vues: i, ratees: i % 3 ? 0 : 1, cree: 1 }));
  S.series.set('q1', { id: 'q1', nom: 'Quiz du dimanche', matieres: ['bio', 'stat', 'hist', 'chi'], genres: ['definition', 'qcm'], nombre: 5, source: 'revoir', maj: 2, resultats: [[2, 5], [3, 5], [3, 5], [4, 5]].map(([ok, total], i) => ({ ok, total, date: i })) });
  S.series.set('q2', { id: 'q2', nom: 'Sciences, réponses rédigées', matieres: ['bio', 'chi'], genres: ['ouverte'], nombre: 10, source: 'revoir', maj: 1, resultats: [] });
  const E = (titre, texte, exemple, question, plusInfos = {}) => ({ titre, texte, exemple, exempleDuCours: true, ajout: '', source: 'Notes de biologie, chapitres 1 à 6', question, rep: null, aides: {}, etat: 'a_faire', essais: 0, ...plusInfos });
  S.lecons.set('l1', { id: 'l1', matiere: 'bio', sujet: 'Respiration cellulaire', blocage: '', objectif: "À la fin, tu sauras suivre le glucose jusqu'à l'ATP et dire ce qui se passe à chaque étape.", plan: ["D'où vient l'énergie", 'La glycolyse', 'Le cycle de Krebs', 'La chaîne respiratoire'], sources: ['Notes de biologie, chapitres 1 à 6'], cartes: [
    { type: 'definition', matiere: 'bio', sujet: 'Respiration cellulaire', boite: 0, due: auj(), vues: 0, ratees: 0, cree: 1, q: 'Glycolyse', r: 'Découpage du glucose en deux pyruvates, dans le cytosol, sans dioxygène.' }, { type: 'ouverte', matiere: 'bio', sujet: 'Respiration cellulaire', boite: 0, due: auj(), vues: 0, ratees: 0, cree: 1, q: "Pourquoi la cellule produit-elle peu d'ATP sans dioxygène ?", r: "Sans accepteur final d'électrons, la chaîne respiratoire s'arrête. Il ne reste que la glycolyse, qui donne 2 ATP par glucose." }],
    i: 2, fini: '', etat: 'en_cours', complet: true, cree: 1, maj: 3, etapes: [
    E("D'où vient l'énergie", "Tes cellules dépensent de l'énergie en permanence. Leur monnaie s'appelle **l'ATP**. La respiration cellulaire sert à en fabriquer : elle démonte le **glucose** petit à petit, avec du dioxygène, et récupère son énergie.\n\nLe bilan : glucose + 6 O₂ → 6 CO₂ + 6 H₂O + énergie.", "C'est la même transformation globale qu'une combustion, mais en de nombreuses petites étapes : l'énergie est captée au lieu de partir d'un coup en chaleur.", { type: 'qcm', q: 'Pourquoi la cellule dégrade-t-elle le glucose en plusieurs étapes ?', choix: ['Pour aller plus vite', "Pour capter l'énergie au lieu de la perdre en chaleur", 'Pour éviter de produire du CO₂', "Pour se passer d'eau"], bonne: 1, r: "Chaque petite étape libère une quantité d'énergie que la cellule peut récupérer." }, { etat: 'compris', rep: { choix: 1, verdict: 'acquis' } }),
    E('La glycolyse', "La première étape a lieu dans le **cytosol**. Le glucose, une molécule à 6 carbones, est coupé en deux **pyruvates** à 3 carbones. La cellule gagne au total **2 ATP** et 2 NADH, des transporteurs d'électrons.\n\nCette étape n'utilise pas de dioxygène.", 'Pendant un sprint, le dioxygène arrive trop lentement : tes muscles comptent alors beaucoup sur la glycolyse.', { type: 'ouverte', q: "Que devient le glucose pendant la glycolyse, et où cela se passe-t-il ?", r: 'Il est coupé en deux pyruvates, dans le cytosol.' }, { etat: 'compris', essais: 1, rep: { texte: 'Il est coupé en deux pyruvates dans le cytosol.', verdict: 'acquis', retour: "C'est exact : le produit et le lieu y sont.", manque: [] } }),
    E('Le cycle de Krebs', "Le pyruvate entre dans la **matrice mitochondriale**. Il y perd un carbone et devient l'**acétyl-CoA**, qui entre dans le cycle de Krebs.\n\nÀ chaque tour, le cycle libère **2 CO₂** et charge des transporteurs d'électrons, le **NADH** et le **FADH₂**. Il produit peu d'ATP directement : son rôle est surtout de remplir ces transporteurs.", 'Un glucose donne deux pyruvates, donc deux acétyl-CoA : le cycle fait **deux tours** par glucose.', { type: 'qcm', q: 'Quel est le rôle principal du cycle de Krebs ?', choix: ["Fabriquer directement presque tout l'ATP", "Charger des transporteurs d'électrons", 'Couper le glucose en deux', "Transformer le dioxygène en eau"], bonne: 1, r: "Le NADH et le FADH₂ portent ensuite leurs électrons à la chaîne respiratoire, qui produit l'essentiel de l'ATP." }, { ajout: "Le CO₂ que tu expires vient en grande partie de cette étape et de l'entrée du pyruvate dans la mitochondrie.", aides: {
      simple: "Imagine un rond-point. L'acétyl-CoA y entre, fait un tour et perd ses carbones sous forme de CO₂. Pendant le tour, des camions, le NADH et le FADH₂, se chargent d'électrons, puis partent les livrer plus loin.", schema: { forme: 'cycle', titre: 'Un tour du cycle de Krebs', blocs: [{ nom: 'Acétyl-CoA', detail: '2 carbones entrent', lien: "se lie à l'oxaloacétate" }, { nom: 'Citrate', detail: '6 carbones', lien: 'libère 2 CO₂' }, { nom: 'Oxaloacétate', detail: '4 carbones, NADH et FADH₂ chargés', lien: 'prêt pour un autre tour' }] } } }),
    E('La chaîne respiratoire', "Le NADH et le FADH₂ livrent leurs électrons à la **membrane interne** de la mitochondrie. Le passage des électrons sert à pomper des **protons** d'un seul côté de la membrane.\n\nEn revenant, les protons font tourner l'**ATP synthase**, qui fabrique l'essentiel de l'ATP. À la fin, le **dioxygène** reçoit les électrons et forme de l'eau.", "C'est le principe d'un barrage : on accumule de l'eau d'un côté, puis son retour fait tourner une turbine.", { type: 'ouverte', q: "Explique pourquoi la production d'ATP chute si le dioxygène manque.", r: "Le dioxygène est l'accepteur final des électrons. Sans lui, la chaîne se bloque, les protons ne sont plus pompés et l'ATP synthase s'arrête." })] });
  const X = [['bio', 'Respiration cellulaire', 'qcm', "Où la cellule produit-elle l'essentiel de son ATP ?", "Au niveau de la membrane interne, grâce au gradient de protons.", 'Pendant la glycolyse', 'confusion', "Tu as confondu l'étape qui démarre la respiration avec celle qui rapporte le plus d'ATP.", 0, 0, 2, ['Pendant la glycolyse', 'Dans la chaîne respiratoire', 'Pendant le cycle de Krebs', 'Dans le noyau'], 1, [{ type: 'qcm', q: "Un poison bloque la membrane interne de la mitochondrie. Qu'arrive-t-il à la production d'ATP ?", choix: ['Elle chute fortement', 'Elle ne change pas', 'Elle augmente', 'Elle passe au noyau'], bonne: 0, r: "La glycolyse continue, mais elle ne donne que 2 ATP par glucose : l'essentiel venait de la chaîne respiratoire." }, { type: 'ouverte', q: "Classe la glycolyse, le cycle de Krebs et la chaîne respiratoire selon l'ATP que chacun rapporte, et justifie le premier rang.", r: "La chaîne respiratoire arrive en tête, car le gradient de protons fait tourner l'ATP synthase. La glycolyse et le cycle de Krebs n'en donnent que 2 chacun." }]],
    ['stat', "Tests d'hypothèse", 'ouverte', 'Que signifie une valeur p de 0,03 ?', "Si l'hypothèse nulle était vraie, on aurait 3 % de chances d'observer un résultat au moins aussi extrême.", "Il y a 3 % de chances que l'hypothèse nulle soit vraie.", 'confusion', "Tu as inversé la condition : la valeur p part de l'hypothèse nulle, elle ne mesure pas sa probabilité.", 0, 1, 2, null, null, [{ type: 'qcm', q: "Une étude annonce p = 0,20. Que peut-on dire ?", choix: ["L'hypothèse nulle est vraie à 20 %", "Un tel écart serait assez courant si l'hypothèse nulle était vraie", "L'effet est prouvé à 80 %", "L'étude est fausse"], bonne: 1, r: "La valeur p dit si l'observation serait surprenante sous l'hypothèse nulle. Ici, elle ne le serait pas." }]],
    ['bio', 'Membrane et transport', 'definition', 'Osmose', "Déplacement net de l'eau à travers une membrane semi-perméable, du milieu le moins concentré vers le plus concentré en solutés.", '', 'oubli', '', 0, 0, 1, null, null, [{ type: 'qcm', q: "On plonge une cellule animale dans de l'eau pure. Que se passe-t-il ?", choix: ['Elle se ratatine', 'Elle gonfle', 'Rien ne change', "Elle perd ses protéines"], bonne: 1, r: "L'eau va vers le milieu le plus concentré en solutés, donc vers l'intérieur de la cellule." }]],
    ['chi', 'Substitutions et éliminations', 'ouverte', 'Prévois le produit du 2-bromobutane avec une base forte et encombrée.', 'Une élimination E2 : le but-1-ène domine, car la base encombrée prend le proton le plus accessible.', 'Une SN2 qui donne le butan-2-ol.', 'methode', "Tu as choisi le mécanisme avant de regarder l'encombrement de la base.", 1, 0, 3, null, null, []],
    ['hist', 'Décolonisation', 'ouverte', 'Explique deux causes de la décolonisation après 1945.', "L'affaiblissement des puissances européennes et la montée des mouvements nationalistes, soutenus par le contexte de la guerre froide.", "L'Europe est affaiblie par la guerre.", 'incomplet', 'La première cause est juste. Il manquait la deuxième.', 2, 1, 1, null, null, []],
    ['stat', 'Lois usuelles', 'qcm', 'Quelle loi compte des succès parmi n essais indépendants ?', 'Chaque essai a la même probabilité de succès.', 'La loi de Poisson', 'confusion', '', -2, 2, 1, ['La loi de Poisson', 'La loi binomiale', 'La loi normale', 'La loi uniforme'], 1, []],
    ['hist', 'Guerre froide', 'definition', 'Doctrine Truman', "Aide américaine aux pays menacés par l'expansion soviétique, annoncée en 1947.", '', 'oubli', '', -1, 2, 2, null, null, []]];
  X.forEach(([m, su, type, q, r, donne, cause, pourquoi, j, reussites, fois, choix, bonne, variantes], i) => S.erreurs.set('e' + i, { id: 'e' + i, origine: 'moi', matiere: m, sujet: su, type, q, r, ...(choix ? { choix, bonne } : {}), donne, cause, causePar: '', pourquoi, fois, reussites, due: plus(auj(), Math.max(0, j)), dernier: plus(auj(), -2), etat: reussites > 1 ? 'corrigee' : 'active', corrigee: reussites > 1 ? auj() : '', variantes, cree: Date.now() - (i < 5 ? 0 : 6) * 864e5, maj: 9 - i }));
  const QD = (q, choix, bonne, r) => ({ q, choix, bonne, r });
  S.chats.set('principal', { id: 'principal', tours: [{ role: 'user', content: 'Fais-moi un QCM sur la respiration cellulaire.' }, { role: 'assistant', content: 'Voici trois questions, de la plus simple à la plus exigeante.', qcm: { id: 'demo', titre: 'Respiration cellulaire', matiere: 'bio', sujet: 'Respiration cellulaire', rep: [1], i: 1, fini: '', questions: [
    QD('Où se déroule la glycolyse ?', ['Dans la matrice mitochondriale', 'Dans le cytosol', 'Dans le noyau', 'Sur la membrane interne'], 1, 'Elle a lieu dans le cytosol et ne demande pas de dioxygène.'),
    QD('Quel est le rôle du dioxygène dans la chaîne respiratoire ?', ['Il découpe le glucose', 'Il transporte les protons', "Il reçoit les électrons à la fin de la chaîne", "Il fabrique directement l'ATP"], 2, "C'est l'accepteur final d'électrons : avec des protons, il forme de l'eau."),
    QD("Un poison laisse passer les protons à travers la membrane interne. Que devient la production d'ATP ?", ['Elle chute', 'Elle double', 'Elle ne change pas', 'Elle se déplace dans le noyau'], 0, "Sans gradient de protons, l'ATP synthase n'a plus rien pour tourner.")] } }] });
  /* Un examen inventé, rangé par chapitre. */
  const QP = (n, q, choix, bonnes, r) => ({ n, q, choix, bonnes, r, d: 'd3' }), CH = (id, nom, ordre, questions, x = {}) => S.chapitres.set(id, { id, matiere: 'bio', nom, ordre, questions, fiche: null, prof: null, style: null, reprise: null, scores: [], maj: 1, ...x });
  CH('bio-membrane', 'Membrane et transport', 0, [
    QP(1, 'Quels transports se font sans dépense d’énergie ?', ['La diffusion simple', 'La pompe Na⁺/K⁺', 'La diffusion facilitée', 'L’osmose', 'L’exocytose'], [0, 2, 3], 'Ces trois transports suivent le gradient. La pompe Na⁺/K⁺ et l’exocytose consomment de l’ATP.'),
    QP(2, 'On place un globule rouge dans une solution hypertonique. Que se passe-t-il ?', ['Il gonfle', 'Il se ratatine', 'Il éclate', 'Rien ne change'], [1], 'L’eau sort de la cellule, vers le milieu le plus concentré en solutés.'),
    QP(3, 'Cochez les affirmations correctes à propos de la bicouche lipidique.', ['Elle laisse passer librement les ions', 'Le cholestérol en règle la fluidité', 'Ses têtes polaires sont tournées vers l’eau', 'Elle est figée à 37 °C'], [1, 2], 'Les ions ont besoin d’une protéine de transport. À 37 °C, les lipides se déplacent dans leur feuillet.')], {
    fiche: { maj: 1, texte: "### À savoir\n- **Diffusion simple** : petites molécules apolaires, du plus concentré vers le moins concentré, sans énergie.\n- **Diffusion facilitée** : même sens, avec une protéine (canal ou transporteur).\n- **Osmose** : l'eau va vers le milieu le plus concentré en solutés.\n- **Transport actif** : contre le gradient, avec de l'ATP. La pompe Na⁺/K⁺ sort 3 Na⁺ et fait entrer 2 K⁺.\n\n### Formules\n| Formule | Symboles et unités |\n|---|---|\n| J = −D · dC/dx | J : flux (mol·m⁻²·s⁻¹), D : coefficient de diffusion (m²/s) |\n| π = i·C·R·T | π : pression osmotique (Pa), C (mol/m³), T (K) |\n\n### Pièges du prof\n- « Facilité » ne veut pas dire « actif » : aucune énergie n'est dépensée.\n- Hypertonique qualifie le milieu, pas la cellule : la cellule y perd son eau." },
    prof: { rep: [[0, 2, 3]], i: 1, fini: '', t: 74 }, scores: [{ g: 'prof', date: plus(auj(), -3), ok: 1, total: 3, t: 312 }] });
  CH('bio-cellulaire-respiration', 'Respiration cellulaire', 1, [
    QP(4, 'Où se déroule le cycle de Krebs ?', ['Dans le cytosol', 'Dans la matrice mitochondriale', 'Dans l’espace intermembranaire', 'Dans le noyau'], [1], 'Le pyruvate entre dans la matrice, où il devient de l’acétyl-CoA.'),
    QP(5, 'Quelles étapes produisent directement de l’ATP ou du GTP ?', ['La glycolyse', 'Le cycle de Krebs', 'L’ATP synthase', 'Le transport des électrons'], [0, 1, 2], 'Le transport des électrons crée le gradient de protons, mais ne fabrique pas d’ATP lui-même.')], { scores: [{ g: 'prof', date: plus(auj(), -2), ok: 2, total: 2, t: 95 }] });
  S.reglages.set('annales', { id: 'annales', matieres: { bio: { sig: '', docs: [{ id: 'd3', corrige: '', total: 5, autres: 2, manque: 0 }] } } });
  S.documents.set('d3', { id: 'd3', titre: 'Examen de biologie, avec corrigé', type: 'examen', matiere: 'bio', parts: 1, taille: 5200, actif: true, cree: 3 }); magasin.textesMem.set('d3', 'Examen fictif.');
  const avant = { bio: [4, 1, 3, 1], stat: [2, 3, 1, 0], hist: [3, 3, 2], chi: [5, 3, 1, 0] };
  S.reglages.set('suivi', { id: 'suivi', maitrise: { [plus(lundi(auj()), -1)]: Object.fromEntries(M.map(([id, , , , , , , su]) => [id, su.map((n, k) => ({ n, v: avant[id][k] }))])) }, cartes: { [plus(auj(), -5)]: { stat: { n: 8, ok: 5 }, hist: { n: 6, ok: 5 } }, [plus(auj(), -1)]: { bio: { n: 9, ok: 7 }, chi: { n: 5, ok: 2 } }, [auj()]: { bio: { n: 4, ok: 3 } } } });
  S.reglages.set('bilans', { id: 'bilans', semaines: { [lundi(auj())]: { date: auj(), texte: "**Ce qui avance** : la respiration cellulaire est passée de fragile à en cours, et tu as terminé deux erreurs de ton carnet.\n\n**Ce qui coince** : tu confonds encore des notions voisines, surtout en statistiques avec la valeur p.\n\n**Pour la suite** : commence par le sujet affiché en priorité, avec une leçon courte, puis reprends les erreurs qui s'y rapportent." } } });
  S.documents.set('d1', { id: 'd1', titre: 'Notes de biologie, chapitres 1 à 6', type: 'cours', matiere: 'bio', parts: 1, taille: 41000, actif: true, cree: 2 }); magasin.textesMem.set('d1', 'Le cycle de Krebs se déroule dans la matrice mitochondriale.');
  S.documents.set('d2', { id: 'd2', titre: 'Plan de cours, statistiques', type: 'plan', matiere: 'stat', parts: 1, taille: 6200, actif: true, cree: 1 }); magasin.textesMem.set('d2', "Plan de cours de statistiques.");
  aller('jour'); rendre(true);
}

/* ---------- Démarrage ---------- */
function demarrer(etat) {
  restaurerUI();
  const savedVue = memoire.lire('ui')?.vue, lue = memoire.lire('ui')?.lecon;      // la leçon ouverte se retrouve après un rechargement
  ui.vue = vueDuHash() || (savedVue && VUES[savedVue] ? savedVue : 'jour');
  if (etat?.ui) { Object.assign(ui, etat.ui); if (etat.demo) chargerDemo(); }
  ui.export = true;
  $('#rail').innerHTML = Object.entries(VUES).filter(([, v]) => !v[3]).map(([k, [t]]) => `<button type="button" data-a="aller" data-v="${k}">${ico(k)}<span>${t}</span>${k === 'cartes' ? '<b id="n-cartes"></b>' : ''}</button>`).join('') + `<button type="button" id="btn-theme" data-a="basculerTheme" aria-label="Changer de thème"></button><button type="button" id="rappel-seance" data-a="reprendre" hidden>${ico('lire')}<span></span></button>`;
  appliquerTheme(memoire.lire('theme'), false);
  rendre(true);
  const surEtat = magasin.surChange; let repris = false;
  magasin.surChange = q => {
    surEtat(q);
    if (repris || !magasin.pret()) return; repris = true;
    if (mn && !S.seances.has(mn.seanceId)) { mn = null; garderMn(); }
    if (etat?.quiz) { quiz = etat.quiz; rendre(true); }
    reprendreVoix(); purgerPhotos();
    if (ui.vue === 'lecons' && lue && S.lecons.has(lue.id)) ouvrirLecon(lue.id, 'lecons', lue.retour in VUES ? lue.retour : 'lecons');
    if (etat?.ui?.seance && S.seances.has(etat.ui.seance)) { rendreSeance(); }
    if (etat?.dlg && D[etat.dlg.nom] && etat.dlg.nom !== 'import') { ouvrir(etat.dlg.nom, etat.dlg.args); remplirForm(etat.valeurs); }
  };
  magasin.ouvrir();
  window.claude?.use?.('sample').then(f => { ia.fn = f; reperePhotos(f); }).catch(() => { ia.fn = null; });
}
addEventListener('hashchange', () => { const v = vueDuHash(); if (v && v !== ui.vue) aller(v); });
let largeur = innerWidth; addEventListener('resize', () => { if (innerWidth !== largeur) { largeur = innerWidth; rendre(); } });
setInterval(() => { if (!document.hidden && ['jour', 'planning'].includes(ui.vue) && !dlg && !ui.seance) rendre(); }, 60000);
addEventListener('pagehide', () => { sauverNotes.flush(); sauverAgent.flush(); verserActivite.flush(); suivreSousous.flush(); });
const { hot } = window.claude || {};
hot?.snapshot?.(() => ({ quiz: quiz && { ...quiz, attente: false }, ui: { ...ui, attente: null }, demo: magasin.mode === 'demo', dlg: dlg?.nom === 'attente' ? null : dlg, valeurs: dlg ? lireForm() : null }));
hot?.ready ? hot.ready(demarrer) : demarrer(hot?.data);

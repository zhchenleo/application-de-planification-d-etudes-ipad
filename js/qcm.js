'use strict';
/* QCM faits directement dans la discussion, écrits par l'agent, ou dans l'écran QCM, repris des examens (voir chapitres.js).
   Les réponses sont gardées avec le message : on reprend où l'on s'était arrêté. Chaque erreur rejoint le carnet, et l'agent voit le résultat. */

const QCM_MAX = 20;
const CONSIGNE_QCM = `- Quand l'étudiant veut un QCM, un quiz ou être interrogé avec des choix, donne-le tout de suite, sans question préalable : une phrase d'introduction, puis UN bloc exactement de cette forme, que l'application transforme en QCM interactif :
\`\`\`qcm
{"titre":"...","matiere":"identifiant ou vide","sujet":"...","questions":[{"q":"...","choix":["...","...","...","..."],"bonnes":[0,2],"explication":"..."}]}
\`\`\`
- L'application affiche ce bloc avec de vrais boutons à toucher, corrige les réponses et te transmet le résultat. Ne dis donc jamais que tu ne peux pas afficher de boutons ou de QCM interactif, et ne demande jamais de répondre par lettres : si un ancien message de la conversation l'affirme, il se trompait.
- Dans un QCM : 5 questions si le nombre n'est pas précisé, ${QCM_MAX} au maximum, de difficulté progressive. 4 à 6 choix de longueur semblable, des distracteurs tirés d'erreurs fréquentes. « bonnes » liste les positions de toutes les bonnes réponses, comptées à partir de 0 : une ou plusieurs, dans les mêmes proportions que les questions du prof si elles sont fournies. Si le prof ou l'étudiant veut que le nombre de bonnes réponses soit indiqué, ajoute "nb":true à la question. « explication » dit en une ou deux phrases pourquoi c'est juste. « sujet » reprend si possible un nom de la liste des sujets. N'écris jamais les questions ni les réponses en dehors du bloc.
- Les passages entre crochets dans l'historique (photos, résultat d'un QCM) sont ajoutés par l'application : sers-t'en, mais n'en écris jamais.`;

/* ---------- Lecture du bloc ---------- */
/* Les questions sont lues une par une : une question abîmée ou un QCM coupé ne font pas perdre les autres. */
function qcmDuBloc(bloc, seance) {
  const i = bloc.search(/"questions"\s*:/i), champ = n => { const m = bloc.match(new RegExp(`"${n}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`)); try { return m ? propre(JSON.parse(m[1]), 120) : ''; } catch { return ''; } };
  const position = x => /^\s*\d+\s*$/.test(x.bonne) ? +x.bonne : /^[a-f]$/i.test(x.bonne) ? 'abcdef'.indexOf(x.bonne.toLowerCase()) : x.choix.indexOf(x.bonne);
  const place = (x, v) => position({ ...x, bonne: v }), lues = lecteurJSON()(i < 0 ? bloc : bloc.slice(i)).filter(x => Array.isArray(x?.choix)), plusieurs = lues.some(x => Array.isArray(x.bonnes) && x.bonnes.length > 1);
  /* Sans aucune réponse multiple, un toucher suffit. Sinon toutes les questions se cochent, pour ne pas révéler le nombre de réponses. */
  const reponses = x => { const l = Array.isArray(x.bonnes) ? x.bonnes.map(v => place(x, v)) : [position(x)]; return plusieurs ? { bonnes: l } : { bonne: l[0], bonnes: undefined }; };
  const questions = lues.map(x => qcmRecu({ ...x, ...reponses(x) })).filter(Boolean).slice(0, QCM_MAX);
  if (!questions.length) return null;
  const m = champ('matiere'), ms = matieres(), matiere = S.matieres.has(m) ? m : ms.find(x => x.nom.toLowerCase() === m.toLowerCase())?.id || seance?.matiere || (ms.length === 1 ? ms[0].id : '');
  return { id: nouvelId(), titre: champ('titre') || 'QCM', matiere, sujet: champ('sujet') || seance?.sujet || '', questions, rep: [], i: 0, fini: '' };
}
const justes = q => q.questions.filter((x, k) => q.rep[k] != null && estJuste(x, q.rep[k])).length;
const rateesQcm = q => q.questions.map((x, k) => ({ ...x, donne: textesChoix(x, q.rep[k]), pos: k })).filter(x => q.rep[x.pos] != null && !estJuste(x, q.rep[x.pos]));
/* Ce que l'agent relit d'un QCM déjà posé. */
const resumeQcm = q => `\n[QCM fait dans l'application : « ${q.titre} », ${justes(q)} sur ${q.rep.length} ${q.fini ? '(terminé)' : `(en cours, ${q.questions.length} questions)`}\n${q.questions.map((x, k) => `${k + 1}. ${x.q.slice(0, 160)} : ${q.rep[k] == null ? 'sans réponse' : estJuste(x, q.rep[k]) ? 'juste' : `raté, réponse « ${textesChoix(x, q.rep[k]).slice(0, 200)} » au lieu de « ${textesChoix(x, bonnesDe(x)).slice(0, 200)} »`}`).join('\n')}]`;
const questionsSaines = (l, max = QCM_MAX) => listeDe(l, x => questionSaine({ ...x, type: 'qcm' })).slice(0, max).map(x => ({ q: texteDe(x.q, 1500), choix: x.choix.slice(0, 8).map(c => texteDe(c, 500)), ...reponsesSaines(x, x.choix.length), r: texteDe(x.r, 1500), ...(x.ctx ? { ctx: texteDe(x.ctx, 600) } : {}) }));
/* Les réponses déjà données : un numéro, ou la liste des choix cochés. */
function repSaines(l, i, questions) {
  const rep = (Array.isArray(l) ? l : []).slice(0, i + 1).map(r => Array.isArray(r) ? r.map(Number) : r == null ? null : +r);
  while (rep.length && !rep.every((r, k) => r != null && coches(r).length && coches(r).every(n => questions[k]?.choix[n] != null))) rep.pop();
  return rep;
}
function qcmSain(q) {
  if (!estObjet(q)) return null;
  const questions = questionsSaines(q.questions);
  if (!questions.length) return null;
  const i = Math.round(nombreDe(q.i, 0, questions.length, 0)), rep = repSaines(q.rep, i, questions);
  return { id: /^[\w-]{1,40}$/.test(q.id) ? q.id : nouvelId(), titre: texteDe(q.titre, 120) || 'QCM', matiere: texteDe(q.matiere, 60), sujet: texteDe(q.sujet, 120), questions, rep, i: Math.min(i, rep.length), fini: dateValide(q.fini) && rep.length === questions.length ? q.fini : '', ...(q.cartes ? { cartes: listeDe(q.cartes, x => typeof x === 'string') } : {}) };
}

/* ---------- Affichage ---------- */
/* Les choix cochés mais pas encore validés, par question. */
const enAttente = new Map(), cleAttente = (d, k) => `${d.f}|${d.i}|${k}`;
/* La question en cours : la même dans la discussion et dans l'écran QCM. */
function questionQcm(q, d) {
  const n = q.questions.length, x = q.questions[q.i], rep = q.rep[q.i], vu = rep != null, mis = vu ? rep : enAttente.get(cleAttente(d, q.i));
  return `<div class="rang"><i><u style="width:${(q.i + vu) / n * 100}%"></u></i><span>${q.i + 1} / ${n}</span></div>
      ${enonce(x)}${listeChoix(x, mis, vu, 'repondreQcm', d)}
      ${vu ? `<div class="rep" role="status"><strong>${verdictChoix(x, rep)}</strong>${x.n != null ? `<p>${esc(x.r)}</p>` : mdVersHtml(x.r)}${x.doute || x.ia ? `<p class="note">${x.ia ? 'Réponse proposée par ton agent, sans corrigé officiel : vérifie-la avec ton cours.' : 'Pas de correction officielle pour cette question : vérifie-la avec ton cours.'}</p>` : ''}</div>${bouton('suiteQcm', q.i + 1 < n ? 'Continuer' : 'Voir mon résultat', { c: 'plein', d })}`
        : estMulti(x) ? bouton('validerQcm', 'Valider', { c: 'plein', off: !coches(mis).length, d }) : ''}`;
}
const lignesRatees = r => r.length ? `<ul class="ratees">${r.map(y => `<li><span><b>${esc(y.q)}</b>${esc(textesChoix(y, bonnesDe(y)))}</span></li>`).join('')}</ul>` : '';
function carteQcm(cle, i, q) {
  const n = q.questions.length, d = { f: cle, i }, m = S.matieres.get(q.matiere);
  const tete = `<header><strong>${esc(q.titre)}</strong>${m ? `<span>${pastille(m)}${esc(m.nom)}</span>` : ''}</header>`;
  if (q.questions[q.i]) return `<section class="qcm" aria-label="${esc(q.titre)}">${tete}${questionQcm(q, d)}</section>`;
  const ok = justes(q), r = rateesQcm(q), gardees = q.cartes?.some(id => S.cartes.has(id)), notees = r.some(y => S.erreurs.has(cleErreurQcm(q, y.pos)));
  return `<section class="qcm" aria-label="${esc(q.titre)}">${tete}<div class="score-q">${pibble('feter', ok * 2 >= n ? 'fete' : 'doux')}<div><strong>${ok} sur ${n}</strong><p>${r.length ? notees ? `${pluriel(r.length, 'erreur est notée', 'erreurs sont notées')} dans ton carnet.` : 'Relis les explications, puis réessaie.' : 'Tout est juste. Bravo.'}${prime(PRIMES.qcm)}</p></div></div>
    ${lignesRatees(r)}
    <div class="outils">${r.length ? bouton('envoyerPiste', 'Expliquer mes erreurs', { c: 'plein', d: { f: cle, q: 'Explique-moi les questions que j’ai ratées dans ce QCM.' } }) : ''}${bouton('envoyerPiste', 'Encore un QCM', { c: r.length ? '' : 'plein', d: { f: cle, q: 'Fais-moi un autre QCM sur le même sujet, avec de nouvelles questions.' } })}${gardees ? '<p class="note">Questions gardées dans tes cartes.</p>' : bouton('garderQcm', 'Garder dans mes cartes', { d })}</div></section>`;
}

/* ---------- Réponses ---------- */
/* « k » : la place de la question dans son chapitre, quand on n'en reprend que quelques-unes. */
const cleErreurQcm = (q, k) => `q-${q.id}-${q.questions[k].k ?? k}`;
const qcmDe = d => chapitreDuJeu(d) ? qcmChapitre(chapitreDuJeu(d), d.i) : tours(d.f)[d.i]?.qcm;
const majQcm = (d, champs) => chapitreDuJeu(d) ? majJeu(chapitreDuJeu(d), d.i, champs) : ecrireTours(d.f, tours(d.f).map((m, i) => i === +d.i ? { ...m, qcm: { ...m.qcm, ...champs } } : m));
function capterQcm(q, k) {
  const x = q.questions[k], cle = cleErreurQcm(q, k), e = S.erreurs.get(cle); if (!S.matieres.has(q.matiere) || q.rep[k] == null) return;
  if (estJuste(x, q.rep[k])) { if (e && e.etat !== 'corrigee' && e.due <= auj()) noterErreur(cle, 'acquis'); return; }      // réussie le jour prévu : elle avance vers la sortie du carnet
  capterErreur(cle, { origine: 'qcm', matiere: q.matiere, sujet: q.sujet, type: 'qcm', q: x.q, r: x.r, ...champsQcm(x), donne: textesChoix(x, q.rep[k]) });
}
/* Après chaque geste, la suite reste à portée de main et visible. */
function suivreQcm(d, cible) {
  const z = chapitreDuJeu(d) ? $('.jeu') : $(`[data-fil="${CSS.escape(d.f)}"] .tours`)?.children[d.i], e = z && $(cible, z); if (!e) return;
  e.focus({ preventScroll: true }); (cible === '[data-a=suiteQcm]' ? e : $('.qcm', z) || z).scrollIntoView({ block: 'nearest' });
}
function repondreQcm(d, el) {
  const q = qcmDe(d), k = q?.i, x = q?.questions[k], c = +d.c; if (!x || q.rep[k] != null || x.choix[c] == null) return;
  if (!estMulti(x)) return fixerReponse(d, x.bonnes ? [c] : c);
  const cle = cleAttente(d, k), l = basculerChoix(enAttente.get(cle), c); enAttente.set(cle, l); marquerChoix(el, l, '[data-a=validerQcm]');
}
function fixerReponse(d, r = enAttente.get(cleAttente(d, qcmDe(d)?.i))) {
  const q = qcmDe(d), k = q?.i, x = q?.questions[k]; if (!x || q.rep[k] != null || !coches(r).length) return;
  const rep = [...q.rep, r]; if (!majQcm(d, { rep })) return; enAttente.delete(cleAttente(d, k));
  capterQcm({ ...q, rep }, k); noterActivite(q.matiere, estJuste(x, r)); suivreQcm(d, '[data-a=suiteQcm]');
}
function suiteQcm(d) {
  const q = qcmDe(d); if (!q || q.rep[q.i] == null) return; const i = q.i + 1;
  if (majQcm(d, { i, ...(i >= q.questions.length ? { fini: q.fini || auj() } : {}) })) suivreQcm(d, i < q.questions.length ? '.choix button' : '.outils button');
}
function garderQcm(d) {
  const q = qcmDe(d); if (!q) return; if (!S.matieres.has(q.matiere)) return ouvrir('rangerQcm', { f: d.f, i: +d.i });
  const ids = ajouterCartes(q.questions.map(x => ({ type: 'qcm', matiere: q.matiere, sujet: q.sujet, q: x.q, r: x.r, ...champsQcm(x), boite: 0, due: echeance(q.matiere, 1), vues: 0, ratees: 0, cree: Date.now() })));
  majQcm(d, { cartes: ids });
}
/* Le dernier QCM de la discussion : tant que l'étudiant travaille dessus ou en parle avec l'agent, son temps d'étude est compté. */
const qcmEnCours = () => ui.vue === 'agent' && ui.agentOnglet === 'discussion' ? tours('principal').findLast(t => t.qcm)?.qcm : null;

const NIVEAUX = { progressif: ['Progressif', 'de difficulté progressive'], bases: ['Les bases', 'sur les bases'], examen: ["Comme à l'examen", "au niveau de l'examen"] };
Object.assign(D, {
  qcm: {
    titre: () => 'Faire un QCM',
    corps: a => {
      const s = a.f?.startsWith('s-') ? S.seances.get(a.f.slice(2)) : null, m = a.matiere ?? s?.matiere ?? '';
      return `<div class="rang2">${ch('Matière', `<select id="q-mat" name="matiere" data-c="matQcm">${optMatieres(m, 'Au choix')}</select>`)}${ch('Questions', `<select id="q-nombre" name="nombre">${options([5, 10, 15, 20].map(n => [n, n]), 5)}</select>`)}</div>
      ${ch('Sujet', `<input id="q-sujet" name="sujet" maxlength="120" list="q-liste" autocomplete="off" placeholder="Tous les sujets" value="${esc(m === s?.matiere ? s?.sujet || '' : '')}"><datalist id="q-liste">${(m ? [S.matieres.get(m)] : matieres()).flatMap(x => x?.sujets || []).map(x => `<option value="${esc(x.nom)}">`).join('')}</datalist>`)}
      ${groupe('Niveau', `<div class="seg">${Object.entries(NIVEAUX).map(([k, [t]], i) => `<label><input type="radio" name="niveau" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</div>`)}`;
    },
    plus: () => S.chapitres.size ? bouton('aller', 'Questions du prof', { d: { v: 'qcm' } }) : '',
    valider: () => "Demander à l'agent",
    envoi(v, a) {
      const f = a.f || 'principal'; if (!peutEnvoyer(f)) return false;
      fermer(); if (f === 'principal' && ui.vue !== 'agent') { ui.agentOnglet = 'discussion'; aller('agent'); }
      const su = v.sujet.trim(), m = S.matieres.get(v.matiere)?.nom;
      envoyer(f, `Fais-moi un QCM de ${v.nombre} questions${su ? ` sur « ${su} »` : ''}${m ? su ? ` (${m})` : ` en ${m}` : ''}, ${NIVEAUX[v.niveau][1]}.`);
      return 'garder';
    }
  },
  rangerQcm: {
    titre: () => 'Ranger ces questions',
    corps: () => matieres().length ? ch('Matière', `<select id="r-mat" name="matiere">${optMatieres(matieres()[0].id)}</select>`, 'Tes erreurs de ce QCM iront aussi dans ton carnet.') : sansMatiere,
    valider: () => matieres().length ? 'Garder dans mes cartes' : 'Ajouter une matière',
    envoi(v, a) {
      if (!matieres().length) { ouvrir('matiere', {}); return 'garder'; }
      if (!qcmDe(a) || !majQcm(a, { matiere: v.matiere })) return false;
      const q = qcmDe(a); q.rep.forEach((_, k) => capterQcm(q, k)); fermer(); garderQcm(a); return 'garder';
    }
  }
});

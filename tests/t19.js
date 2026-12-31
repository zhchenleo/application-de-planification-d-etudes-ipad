// Écran QCM : examens importés découpés par chapitre, mot pour mot, réponses multiples, scores, reprise des erreurs. Examen inventé.
require('./commun')('chapitres', async (p, ok, B) => {
  const pause = (n = 150) => p.waitForTimeout(n), n = s => p.locator(s).count(), texte = async s => (await p.innerText(s)).replace(/[\u00a0\u202f]/g, ' '), cap = x => p.screenshot({ path: `${B}/vues/chap-${x}.png` });
  const EXAMEN = `Examen blanc de biologie
Cochez toutes les propositions correctes.
1. La cellule
Question 1. Quels organites contiennent
de l'ADN ?
A. Le noyau
B. La mitochondrie
C. Le ribosome
Page 1 / 2
Question 2. Associez chaque organite à sa fonction. Notez la lettre.
A. Traduction
B. Digestion
Question 3. Quelle est la taille d'une bactérie (2 bonnes réponses) ?
A. 2 × 10−6 m C. 2 µm
B. 2 m D. 2 km
2. Énergie et métabolisme
Question 4. Où se déroule le cycle de Krebs (1 bonne réponse) ? On note x2 le carré.
A. Dans le cytosol
B. Dans le noyau
C. Dans la matrice
Question 5. Expliquez le rôle de l'ATP.
Question 6. Même cycle. Que libère-t-il ?
A. Du CO2
B. De l'O2`;
  const CORRIGE = `Corrigé de l'examen blanc de biologie
* = pas de correction officielle, à vérifier
1. La cellule
1 A – B Le ribosome est fait d'ARN
et de protéines.
2 B Voir le cours.
3 A – C 2 × 10−6 m = 2 µm.
Page 1 / 1
2. Énergie et métabolisme
4 C * Dans la matrice <img src=x onerror="window.__xss=1">.
5 L'ATP transporte l'énergie.
6 A Deux par tour.
À corriger : rien.`;
  /* lecture seule, sans l'application */
  let r = await p.evaluate(([e, c]) => questionsDExamen(e, c), [EXAMEN, CORRIGE]), q = r.parties[0].questions;
  ok('parties et ordre du prof', r.parties.map(x => x.nom).join('|') === 'La cellule|Énergie et métabolisme' && r.parties.map(x => x.questions.map(y => y.n).join()).join('|') === '1,3|4,6', r); ok('associations et réponses rédigées écartées', r.autres === 2 && r.manque === 0 && r.total === 4);
  ok('énoncé mot pour mot, sans pied de page', q[0].q === "Quels organites contiennent de l'ADN ?" && q[0].choix.join('|') === 'Le noyau|La mitochondrie|Le ribosome', q[0]); ok('réponses multiples du corrigé', q[0].bonnes.join() === '0,1' && q[0].r === "Le ribosome est fait d'ARN et de protéines.");
  ok('choix sur deux colonnes et exposants', q[1].choix.join('|') === '2 × 10⁻⁶ m|2 m|2 µm|2 km', q[1]); ok('nombre de réponses annoncé comme le prof', r.parties.every(x => x.questions.every(y => y.nb))); ok('réponse non officielle signalée', r.parties[1].questions[0].doute === true && !q[0].doute); ok('renvoi à la question d’avant', /Expliquez le rôle/.test(r.parties[1].questions[1].ctx), r.parties[1]);
  r = await p.evaluate(() => questionsDExamen('1) Première question sur la membrane ?\na) oui\nb) non\nRéponse : a. Parce que oui.\n2) Deuxième question ?\na) un\nb) deux\nc) trois\nRéponses : a, c\n3) Troisième ?\na) x\nb) y\nRéponse : b')); ok('réponses écrites sous chaque question', r.total === 3 && r.parties[0].questions[1].bonnes.join() === '0,2' && r.parties[0].questions[0].r === 'Parce que oui.', r);
  r = await p.evaluate(e => questionsDExamen(e, ''), EXAMEN); ok('sans corrigé : rien d’inventé', r.total === 0 && r.manque === 4); ok('notes sans question', (await p.evaluate(() => questionsDExamen('Des notes.\nA. Premier point\nB. Deuxième point').total)) === 0);
  /* sans matière, puis import */
  await p.click('#rail [data-v=qcm]'); ok('écran vide expliqué', (await texte('.vide')).includes('Ajoute une matière'));
  await p.evaluate(async ([e, c]) => {
    magasin.ecrire('matieres', 'bio', { nom: 'Biologie', examDate: plus(auj(), 9), examHeure: '', difficulte: 3, objectifH: 10, maitrise: 0, teinte: 0, sujets: [{ nom: 'Énergie et métabolisme', maitrise: 4 }, { nom: 'Génétique', maitrise: 0 }] }); magasin.ecrire('matieres', 'chi', { nom: 'Chimie', examDate: plus(auj(), 20), difficulte: 3, objectifH: 10, maitrise: 0, teinte: 1, sujets: [] });
    for (const [id, titre, t] of [['c1', 'Corrige_Examen_blanc_biologie', c], ['e1', 'Examen_blanc_biologie', e]]) magasin.ecrire('documents', id, { titre, type: 'examen', matiere: 'bio', taille: t.length, parts: await magasin.ecrireTexte(id, t), actif: true, cree: 1 });
    reglerPibble(true, Object.fromEntries(Object.keys(ROLES).map(k => [k, true])));
  }, [EXAMEN, CORRIGE]); await p.waitForFunction(() => S.chapitres.size === 2); await pause(200);
  ok('rangement annoncé', (await texte('#toast')).includes("4 questions d'examen rangées par chapitre")); ok('sujets complétés sans doublon', await p.evaluate(() => S.matieres.get('bio').sujets.map(s => s.nom + s.maitrise).join('|')) === 'Énergie et métabolisme4|Génétique0|La cellule0');
  ok('liste des chapitres', (await texte('.chaps')).includes('La cellule') && await n('.chap') === 3 && (await texte('.chap >> nth=0')).includes('2 questions du prof')); ok('deux exercices signalés', (await texte('.qcm-page')).includes("2 questions de tes examens ne sont pas des QCM")); ok('un seul bouton principal', await n('.chaps .b.plein') === 1); await cap('liste');
  /* répondre : on coche, puis on valide */
  await p.click('.chap >> nth=0 >> .b'); ok('question du prof affichée', (await texte('.jeu .q')) === "Quels organites contiennent de l'ADN ?" && (await texte('.consigne-q')) === '2 bonnes réponses' && await p.isDisabled('[data-a=validerQcm]'));
  await p.click('.jeu .choix button >> nth=0'); await p.click('.jeu .choix button >> nth=2'); ok('choix cochés', await n('.jeu [aria-pressed=true]') === 2); await p.evaluate(() => { magasin.ecrire('reglages', 'dispos', dispos()); magasin.modifier('matieres', 'chi', { lieu: 'x' }); }); await pause(200); ok('cochés gardés pendant un enregistrement', await n('.jeu [aria-pressed=true]') === 2);
  await p.click('.jeu .choix button >> nth=2'); await p.click('.jeu .choix button >> nth=2'); await p.click('[data-a=validerQcm]'); ok('tout ou rien', (await texte('.jeu .rep')).includes('Pas tout à fait. Il fallait cocher A et B') && await n('.jeu .bon') === 1 && await n('.jeu .oubli') === 1 && await n('.jeu .faux') === 1); await cap('corrige');
  ok('suite à portée', await p.evaluate(() => document.activeElement.dataset.a) === 'suiteQcm'); let e = await p.evaluate(() => [...S.erreurs.values()][0]); ok('erreur au carnet', e.bonnes.join() === '0,1' && e.donne === 'Le noyau ; Le ribosome' && e.sujet === 'La cellule' && e.matiere === 'bio', e);
  await p.reload(); await pause(400); await p.click('#rail [data-v=qcm]'); ok('reprise après rechargement', (await texte('.chap >> nth=0 >> .b')) === 'Reprendre'); await p.click('.chap >> nth=0 >> .b'); await p.click('[data-a=suiteQcm]'); ok('nombre déjà dit par le prof : pas répété', await n('.consigne-q') === 0);
  await p.click('.jeu .choix button >> nth=2'); await p.click('.jeu .choix button >> nth=0'); await p.click('[data-a=validerQcm]'); ok('bonne réponse dans le désordre', (await texte('.jeu .rep')).startsWith('Bonne réponse')); await p.click('[data-a=suiteQcm]');
  ok('résultat', (await texte('.score-q')).includes('1 sur 2') && (await texte('.score-q')).includes('1 erreur est notée') && (await texte('.score-q')).includes('+5 sousous') && await n('.resultat .ratees li') === 1); await cap('resultat'); ok('score gardé', await p.evaluate(() => { const s = chapitresDe('bio')[0].scores; return s.length === 1 && s[0].ok === 1 && s[0].total === 2 && s[0].g === 'prof'; }));
  await p.evaluate(() => suivreSousous.flush()); ok('sousous gagnés une fois', await p.evaluate(() => Object.keys(niche().gains).filter(k => k.startsWith('q-')).length) === 1);
  /* refaire ses erreurs */
  await p.click('[data-a=refaireErreurs]'); ok('seulement les ratées', (await texte('.jeu .rang')) === '1 / 1' && (await texte('.jeu .mat')) === 'Tes erreurs'); for (const k of [0, 1]) await p.click(`.jeu .choix button >> nth=${k}`); await p.click('[data-a=validerQcm]'); await p.click('[data-a=suiteQcm]'); ok('tout juste', (await texte('.score-q')).includes('Tout est juste')); ok('une seule erreur au carnet, pas de double', await p.evaluate(() => S.erreurs.size === 1 && [...S.erreurs.values()][0].fois === 1 && [...S.erreurs.values()][0].reussites === 0));
  await p.evaluate(() => { const [id] = S.erreurs.keys(); magasin.modifier('erreurs', id, { due: auj() }); refaireErreurs(chapitresDe('bio')[0].id, 'prof'); }).catch(() => {}); await p.evaluate(() => { const c = chapitresDe('bio')[0]; magasin.modifier('chapitres', c.id, { reprise: { ks: [0], rep: [], i: 0, fini: '', t: 0 } }); lancerJeu(c.id, 'reprise', true); }); for (const k of [0, 1]) await p.click(`.jeu .choix button >> nth=${k}`); await p.click('[data-a=validerQcm]'); ok('réussie le jour prévu : elle avance', await p.evaluate(() => [...S.erreurs.values()][0].reussites) === 1);
  /* chapitre suivant : une seule réponse annoncée, un toucher suffit ; réponse non officielle ; rappel de l'énoncé */
  await p.click('[data-a=suiteQcm]'); await p.click('.resultat [data-a=lancerJeu]'); ok('chapitre suivant', (await texte('.jeu h1')).includes('Énergie') && await n('[data-a=validerQcm]') === 0); await p.click('.jeu .choix button >> nth=2'); ok('un toucher suffit', (await texte('.jeu .rep')).startsWith('Bonne réponse') && (await texte('.jeu .rep')).includes('Pas de correction officielle')); ok('pas d’injection', await p.evaluate(() => window.__xss) === undefined);
  await p.click('[data-a=suiteQcm]'); ok('énoncé précédent rappelé', (await texte('.rappel-q')).includes("Expliquez le rôle de l'ATP")); ok('temps d’étude compté', await p.evaluate(() => matiereEtudiee()) === 'bio'); await p.evaluate(() => { jeu.depuis -= 65000; battreChrono(); }); ok('chrono', /^1:0\d$/.test(await texte('[data-chrono]')), await texte('[data-chrono]')); await p.click('[data-a=quitterJeu]'); ok('temps gardé en quittant', await p.evaluate(() => chapitresDe('bio')[1].prof.t >= 65)); ok('retour au chapitre', (await texte('.actions-c')).includes('Reprendre à la question 2'));
  /* un nouvel import ne touche ni aux scores ni aux résumés */
  await p.evaluate(async () => { magasin.modifier('chapitres', chapitresDe('bio')[0].id, { fiche: { texte: 'Ma fiche', maj: 1 } }); magasin.ecrire('documents', 'e2', { titre: 'Examen final 2032', type: 'examen', matiere: 'bio', taille: 9, parts: await magasin.ecrireTexte('e2', "1. La cellule\nQuestion 1. Quels organites contiennent de l'ADN ?\nA. Le noyau\nB. La mitochondrie\nC. Le ribosome\nRéponses : A, B\nQuestion 2. Que contient le noyau ?\nA. Des chromosomes\nB. Des ribosomes assemblés\nRéponse : A\nQuestion 3. Quel est le plus petit ?\nA. Un atome\nB. Une cellule\nRéponse : A"), actif: true, cree: 2 }); });
  await p.waitForFunction(() => chapitresDe('bio')[0].questions.length === 4); ok('deuxième examen fusionné, question commune une seule fois', await p.evaluate(() => { const c = chapitresDe('bio'); return S.chapitres.size === 2 && c[0].fiche.texte === 'Ma fiche' && c[0].scores.length === 3 && c[0].prof === null && c[1].prof.rep.length === 1; }), await p.evaluate(() => chapitresDe('bio').map(c => [c.nom, c.questions.length, c.scores.length, c.prof])));
  ok('sauvegarde et restauration', await p.evaluate(() => { const c = chapitresDe('bio')[1], b = normaliserEntree('chapitres', JSON.parse(JSON.stringify(c)), c.id), a = normaliserEntree('chapitres', { questions: [{ q: 'x', choix: ['a', 'b'], bonnes: [9] }], prof: { rep: 'z', i: 4 }, scores: 'non', fiche: 3 }, 'z'); return b.prof.rep.length === 1 && b.questions.length === c.questions.length && b.questions[0].doute === true && a.questions.length === 0 && a.prof === null && a.scores.length === 0 && a.fiche === null; }));
  /* accueil, matière supprimée */
  await p.click('#rail [data-v=jour]'); ok('prochain QCM sur l’accueil', (await texte('aside')).includes('QCM commencé') && (await texte('aside')).includes('Énergie et métabolisme')); await p.click('aside [data-a=lancerJeu]'); ok('repris là où on en était', (await texte('.jeu .rang')) === '2 / 2');
  await p.click('#rail [data-v=qcm]'); ok('le menu ramène à la liste', await n('.chaps') === 1); await p.click('.puces-m [data-m=chi]'); ok('matière sans examen', (await texte('.vide')).includes('Importe un ancien examen de Chimie')); ok('choix de matière gardé', await p.evaluate(() => JSON.parse(localStorage.getItem('pibble-study.ui')).matiereQcm) === 'chi');
  await p.evaluate(() => { dlg = { nom: 'matiere', args: { id: 'bio' } }; A.supprimer(); }); await pause(); ok('chapitres supprimés avec la matière', await p.evaluate(() => S.chapitres.size) === 0); await p.click('#toast button'); await pause(); ok('et annulables', await p.evaluate(() => S.chapitres.size) === 2);
}, { w: 1024, h: 900 });

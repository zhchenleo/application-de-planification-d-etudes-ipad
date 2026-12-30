// Modèle de l'agent : demandé à chaque appel, et affiché seulement quand la réponse le confirme.
require('./commun')('modèle', async (p, ok, B) => {
  await p.evaluate(() => { magasin.ecrire('matieres', 'm1', { nom: 'Biologie', examDate: plus(auj(), 9), examHeure: '', difficulte: 3, objectifH: 5, teinte: 0, maitrise: 0, sujets: [{ nom: 'Membrane', maitrise: 1 }] }); ui.agentOnglet = 'perso'; aller('agent'); });
  const ligne = () => p.innerText('[data-modele]'), dire = async t => { await p.fill('#compo-principal', t); await p.click('.compo [type=submit]'); await p.waitForFunction(() => !fil('principal').enCours && tours('principal').length); await p.waitForTimeout(80); };
  ok('rien d’affirmé avant la première réponse', (await ligne()).startsWith('Envoie un message'));
  await dire('Bonjour'); ok('modèle confirmé par la réponse', (await ligne()).includes('a bien répondu')); await p.screenshot({ path: `${B}/vues/modele.png` });
  await p.evaluate(() => { __mode = 'autreModele'; }); await dire('Encore'); ok('remplacement signalé', (await ligne()).includes('un autre modèle')); await p.reload(); await p.waitForTimeout(300); ok('information gardée après rechargement', (await ligne()).includes('un autre modèle'));
  await p.evaluate(async () => { await cartesAgent({ matieres: ['m1'], nombre: 5, genres: ['qcm'] }); await planAgent(creneaux(auj(), plus(auj(), 5)), '').catch(() => {}); });
  ok('même modèle pour les cartes et le planning', await p.evaluate(() => __options.length >= 2 && __options.every(o => o.model === MODELE.id && o.modelTier === 'complex')), await p.evaluate(() => __options));
});

// Coin de Pibble : sousous gagnés en étudiant, repas, jeux, sommeil pendant le travail, rôle coupé, thème clair d'automne.
require('./commun')('niche', async (p, ok) => {
  const pause = (n = 120) => p.waitForTimeout(n), texte = async s => (await p.innerText(s)).replace(/\u00a0/g, ' '), n = s => p.locator(s).count(), solde = () => p.evaluate(() => sousous()), niche = () => p.evaluate(() => S.reglages.get('niche'));
  const fermer = () => p.click('dialog [data-a=fermer]');
  await p.evaluate(() => {
    magasin.ecrire('matieres', 'bio', { nom: 'Biologie', examDate: plus(auj(), 9), examHeure: '', difficulte: 3, objectifH: 10, maitrise: 0, teinte: 0, sujets: [{ nom: 'Membrane', maitrise: 1 }] });
    magasin.ecrire('seances', 's', { date: auj(), debut: '18:00', duree: 60, matiere: 'bio', sujet: 'Membrane', objectif: 'Résumer', etat: 'prevue', etapes: [], notes: '' });
  }); await pause(300);
  /* avant l'accord */
  ok('pas de sousous avant l’accord', await n('.etat-jour [data-n=niche]') === 0 && await p.getAttribute('.p-btn', 'data-n') === 'pibble');
  await p.click('[data-a=garderPibble]'); await pause(); ok('bourse vide au départ', (await texte('.etat-jour .outils')).includes('0 sousou') && await p.getAttribute('.p-btn', 'data-n') === 'niche');
  /* gains */
  await p.evaluate(() => magasin.ecrire('seances', 'v', { date: plus(auj(), -1), debut: '10:00', duree: 60, minutes: 40, matiere: 'bio', sujet: '', objectif: '', etat: 'faite', etapes: [], notes: '' })); ok('une minute, un sousou', await solde() === 40, await solde());
  await p.evaluate(() => { magasin.ecrire('reglages', 'temps', { jours: { [auj()]: { bio: 7 } } }); magasin.ecrire('lecons', 'l', { matiere: 'bio', sujet: 'Membrane', blocage: '', objectif: '', plan: [], etapes: [], cartes: [], sources: [], i: 0, fini: auj(), etat: 'terminee', complet: true, cree: 1, maj: 1 }); magasin.ecrire('erreurs', 'e', { type: 'ouverte', matiere: 'bio', sujet: '', q: 'Q', r: 'R', donne: 'x', cause: '', pourquoi: '', etat: 'corrigee', corrigee: auj(), due: auj(), fois: 1, reussites: 2, variantes: [], cree: 1, maj: 1 }); });
  ok('temps hors séance, leçon et erreur récompensés', await solde() === 62, await solde()); await pause(300); await p.clock.runFor(2000); await pause(300); await p.clock.runFor(2000); await pause(); ok('chaque gain enregistré une fois', JSON.stringify(Object.entries((await niche()).gains).map(([k, n]) => k[0] + n).sort()) === '["e5","l10","s40","t7"]', await niche()); await p.evaluate(() => magasin.modifier('seances', 'v', { date: plus(auj(), 1) })); ok('séance déplacée : pas comptée deux fois', await solde() === 62);
  await p.evaluate(() => magasin.effacer('seances', 'v')); ok('un gain ne se reprend pas', await solde() === 62);
  /* caresses et balle */
  await p.click('.etat-jour .outils [data-n=niche]'); ok('coin ouvert', (await texte('dialog h2')) === 'Le coin de Pibble' && await n('.menu-p button') === 6 && (await texte('.bourse')).includes('62 sousous'));
  await p.click('.p-scene'); ok('caresse', await n('#niche .pibble.calin') === 1 && await p.evaluate(() => document.activeElement?.dataset.cle === 'p')); const t1 = await texte('.bulle-p'); await p.click('#niche [data-a=caresser] >> nth=1'); ok('une autre réaction', await texte('.bulle-p') !== t1);
  await p.click('[data-a=jouerPibble]'); ok('balle', await n('#niche .pibble.joue') === 1); await p.clock.runFor(3000); ok('puis il se repose', await n('#niche .pibble.assis') === 1);
  /* repas */
  await p.click('.menu-p [data-k=croquettes]'); await pause(); const a = await niche(); ok('repas acheté et mangé', await solde() === 52 && a.depense === 10 && a.mange.croquettes === 1 && await n('#niche .pibble.mange') === 1 && await n('.servi') === 1, a);
  ok('bourse à jour', (await texte('.bourse')).includes('52 sousous')); await p.click('.menu-p [data-k=tarte]'); await pause(); ok('deuxième repas', await solde() === 2);
  await p.click('.menu-p [data-k=pomme]'); ok('trop cher : rien ne part', await solde() === 2 && (await texte('.bulle-p')) === "Il manque 13 sousous, soit 13 minutes d'étude." && await n('.menu-p .cher') === 6, await texte('.bulle-p'));
  await p.evaluate(() => magasin.ecrire('reglages', 'temps', { jours: { [auj()]: { bio: 207 } } })); await p.evaluate(() => { const x = S.reglages.get('niche'); magasin.ecrire('reglages', 'niche', { ...x, ventre: { v: 90, t: Date.now() } }); }); await p.click('.menu-p [data-k=os]'); await pause(); ok('repu : les sousous restent', await solde() === 202 && (await texte('.bulle-p')).includes('n’a plus faim'), await solde());
  await p.clock.fastForward(3 * 3600000); ok('il digère', await p.evaluate(() => ventre()) < 60); await p.click('.menu-p [data-k=os]'); await pause(); ok('il mange de nouveau', (await niche()).mange.os === 1); await p.clock.runFor(5000); await fermer();
  /* rechargement */
  await pause(300); const avant = await solde(); await p.reload(); await p.waitForTimeout(500); ok('tout est retrouvé', await solde() === avant && (await niche()).mange.tarte === 1, [avant, await solde()]);
  /* il dort pendant l'étude */
  await p.evaluate(() => { aller('jour'); demarrerSeance('s'); }); await p.click('[data-a=minuterie]'); ok('il dort pendant le travail', await n('#minuteur .pibble.dort') === 1); await p.clock.runFor(3 * 60000 + 600); ok('sousous gagnés en direct', (await texte('.phase')).includes('+3 sousous') && await solde() === avant + 3, [avant, await solde()]);
  await p.click('#minuteur .p-btn'); ok('on ne le réveille pas', (await texte('.bulle-p')).includes('il dort') && await n('.menu-p button:disabled') === 6 && await p.isDisabled('.p-scene') && await n('#niche [data-a=jouerPibble]') === 0);
  await p.clock.fastForward(23 * 60000); await pause(); ok('il se réveille à la pause', await n('#niche [data-a=jouerPibble]') === 1 && await n('.menu-p button:disabled') === 0 && (await texte('#toast')).includes('+25 sousous') && (await texte('#toast')).includes('se réveille')); await fermer(); ok('il joue près du minuteur', await n('#minuteur .pibble.joue') === 1);
  await p.click('.barre [data-n=bilan]'); await p.check('dialog [name=maitrise][value="3"]', { force: true }); await p.click('dialog [type=submit]'); await pause(); ok('séance enregistrée avec ses sousous', (await texte('#toast')).includes('+25 sousous') && await solde() === avant + 25, [await texte('#toast'), await solde()]);
  /* rôle coupé */
  await p.evaluate(() => reglerPibble(true, { ...reglagePibble().roles, sousous: false })); await pause(300); ok('rôle « sousous » coupé seul', await n('.etat-jour .outils [data-n=niche]') === 0 && await n('.p-btn .pibble') === 1 && await p.evaluate(() => prime(5)) === ''); await p.click('.p-btn'); ok('coin sans achats', await n('.menu-p') === 0 && await n('.bourse') === 0 && await n('#niche [data-a=caresser]') === 2);
  await p.click('dialog [data-n=pibble]'); ok('réglages accessibles depuis le coin', await n('.roles-p .act') === 5 && !await p.isChecked('dialog [name=sousous]')); await fermer();
  /* restauration */
  ok('restauration saine', await p.evaluate(() => { const x = normaliserEntree('reglages', { gains: { 's-abc': 30, hier: 5, 's-d': -3, 'l-e': 'x' }, depense: 'beaucoup', mange: { tarte: 2, chocolat: 4, __proto__: 1 }, ventre: { v: 900, t: 'x' } }, 'niche'); return JSON.stringify(x.gains) === '{"s-abc":30}' && x.depense === 0 && JSON.stringify(x.mange) === '{"tarte":2}' && x.ventre.v <= 100 && x.ventre.t === 0; }));
  /* thème et décor */
  await p.emulateMedia({ colorScheme: 'dark' }); await p.reload(); await p.waitForTimeout(400); ok('clair par défaut, même si l’iPad est en sombre', await p.evaluate(() => document.documentElement.dataset.theme) === 'light'); await p.click('#btn-theme'); await p.reload(); await p.waitForTimeout(400); ok('soir d’automne gardé si choisi', await p.evaluate(() => document.documentElement.dataset.theme) === 'dark' && await p.getAttribute('#meta-theme', 'content') === '#2e1d23');
  await p.evaluate(() => { document.querySelector('.pluie-f')?.remove(); pluieFeuilles(); }); ok('feuilles décoratives seulement', await p.getAttribute('.pluie-f', 'aria-hidden') === 'true' && await p.evaluate(() => getComputedStyle(document.querySelector('.pluie-f')).pointerEvents) === 'none'); await p.clock.runFor(9000); ok('puis elles disparaissent', await n('.pluie-f') === 0);
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => pluieFeuilles()); ok('pas de feuilles si moins d’animations', await n('.pluie-f') === 0);
}, { horloge: '2027-01-06T10:30:00' });

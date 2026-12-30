// Pibble : présentation, accord, rôles séparés, masquage partout, persistance, restauration.
require('./commun')('pibble', async (p, ok) => {
  const pause = (n = 120) => p.waitForTimeout(n), texte = async s => (await p.innerText(s)).replace(/\u00a0/g, ' '), n = s => p.locator(s).count(), regle = () => p.evaluate(() => { const { id, ...r } = S.reglages.get('pibble') || {}; return r; });
  ok('aucun Pibble sur l’accueil vide', await n('#vue .pibble') === 0);
  await p.evaluate(() => {
    magasin.ecrire('matieres', 'bio', { nom: 'Biologie', examDate: plus(auj(), 9), examHeure: '', difficulte: 3, objectifH: 10, maitrise: 0, teinte: 0, sujets: [{ nom: 'Membrane', maitrise: 1 }] });
    for (let i = 0; i < 3; i++) magasin.ecrire('cartes', 'k' + i, { type: 'definition', matiere: 'bio', sujet: 'Membrane', q: 'Question ' + i, r: 'Réponse', due: auj(), boite: 0, vues: 0, ratees: 0, cree: i });
    magasin.ecrire('seances', 's', { date: auj(), debut: '18:00', duree: 60, matiere: 'bio', sujet: 'Membrane', objectif: 'Résumer', etat: 'prevue', etapes: [], notes: '' });
  }); await pause(300);
  /* présentation */
  ok('Pibble se présente et demande', (await texte('.etat-jour .mot')).includes("moi c'est Pibble") && await p.isVisible('[data-a=garderPibble]') && await p.isVisible('[data-a=masquerPibble]')); ok('rien d’actif avant l’accord', await p.evaluate(() => !Object.keys(ROLES).some(pibbleFait)));
  await p.click('[data-a=masquerPibble]'); await pause(); ok('refus respecté partout', await n('.pibble') === 0 && (await regle()).actif === false && (await texte('#toast')).includes('Agent, onglet Personnaliser')); ok('énergie toujours disponible', await p.isVisible('.etat-jour.seul .energie'));
  await p.click('#rail [data-v=agent]'); ok('agent sans visage', await n('.col-chat .pibble') === 0); ok('réglage retrouvé dans Personnaliser', (await texte('.compagnon')).includes('Masqué'));
  /* réactivation et rôles */
  await p.click('.compagnon [data-n=pibble]'); ok('réglages lisibles', await n('.roles-p .act') === 5 && !await p.isChecked('dialog [name=actif]')); await p.check('dialog [name=actif]'); await p.click('dialog [type=submit]'); await pause();
  ok('réactivé avec tous ses rôles', JSON.stringify(await regle()) === '{"actif":true,"roles":{"commencer":true,"seance":true,"sousous":true,"feter":true,"visage":true}}', await regle()); ok('visage de l’agent', await n('.col-chat h1 .pibble') === 1 && await n('.debut .pibble') === 1);
  await p.evaluate(() => { window.__tenir = true; window.__lenteur = 2500; }); await p.fill('#compo-principal', 'Bonjour'); await p.click('.compo [type=submit]'); await p.waitForSelector('.pense'); ok('il réfléchit avec l’agent', await n('.pense .pibble') === 1); await p.click('[data-a=arreterFil]').catch(() => {}); await p.evaluate(() => { window.__tenir = false; window.__lenteur = 0; });
  await p.click('#rail [data-v=jour]'); ok('premier pas proposé', (await texte('.mot')).includes('cinq minutes') && await n('.p-btn .pibble') === 1); ok('bouton décrit', await p.getAttribute('.p-btn', 'aria-label') === 'Voir le coin de Pibble' && await p.getAttribute('.p-btn .pibble', 'aria-hidden') === 'true');
  await p.click('[data-a=cinqMinutes]'); await pause(); ok('l’étape la plus courte s’ouvre', await n('.quiz-page') === 1 && await p.evaluate(() => quiz.liste?.length === 3 || carteEnCours()?.matiere === 'bio'));
  await p.clock.fastForward(200000); ok('rien avant cinq minutes', !(await p.isVisible('#toast')) || !(await texte('#toast')).includes('Cinq minutes')); await p.clock.fastForward(110000); ok('arrêt proposé après cinq minutes', (await texte('#toast')).includes('Tu peux t’arrêter là') && await n('#toast .pibble') === 1); await p.click('#toast .b'); await pause(); ok('retour à l’accueil', await p.evaluate(() => ui.vue === 'jour' && !quiz && !cinq));
  /* fin de quiz */
  const finir = async () => { await p.evaluate(() => { aller('cartes'); lancerQuiz(['k0'], 'cartes', {}); rendre(true); quiz.revele = true; peindreQuiz(); repondre('acquis'); peindreQuiz(); }); await pause(); };
  await finir(); ok('fin de quiz fêtée', await n('.fin .pibble.fete') === 1);
  await p.evaluate(() => { reglerPibble(true, { ...reglagePibble().roles, feter: false }); }); await finir(); ok('rôle « fêter » coupé seul', await n('.fin .pibble') === 0 && await p.evaluate(() => pibbleFait('seance')));
  /* séance */
  await p.evaluate(() => { aller('jour'); demarrerSeance('s'); }); ok('près du minuteur', await n('#minuteur .pibble.assis') === 1); await p.click('[data-a=minuterie]'); ok('il dort pendant le travail', await n('#minuteur .pibble.dort') === 1);
  await p.evaluate(() => { document.querySelector('#minuteur .pibble').dataset.meme = '1'; }); await p.clock.runFor(3000); ok('pas redessiné chaque seconde', await n('#minuteur .pibble[data-meme]') === 1); await p.clock.fastForward(25 * 60000); ok('il joue pendant la pause', await n('#minuteur .pibble.joue') === 1);
  await p.evaluate(() => reglerPibble(true, { ...reglagePibble().roles, seance: false })); await pause(); ok('séance sans Pibble', await n('#minuteur .pibble') === 0 && await n('.chiffres') === 1); await p.click('[data-a=quitterSeance]');
  await p.click('.p-btn'); await p.click('dialog [data-n=pibble]'); ok('état des rôles gardé', !await p.isChecked('dialog [name=seance]') && !await p.isChecked('dialog [name=feter]') && await p.isChecked('dialog [name=visage]')); await p.click('dialog [data-a=fermer]');
  /* persistance et restauration */
  await pause(300); await p.reload(); await p.waitForTimeout(500); const r = await regle(); ok('choix retrouvés après rechargement', r.actif && !r.roles.seance && r.roles.visage && await n('.p-btn .pibble') === 1, r);
  ok('restauration saine', await p.evaluate(() => { const a = normaliserEntree('reglages', { actif: 'oui', roles: 'x' }, 'pibble'), b = normaliserEntree('reglages', { actif: true, roles: { feter: false, autre: 1 } }, 'pibble'); return a.actif === false && a.roles.feter === true && b.roles.feter === false && !('autre' in b.roles); }));
  await p.emulateMedia({ reducedMotion: 'reduce' }); ok('immobile si demandé', await p.evaluate(() => { document.querySelector('.pibble').classList.add('cligne'); return getComputedStyle(document.querySelector('.pibble .p-yeux')).animationName; }) === 'none');
}, { horloge: '2027-01-06T10:30:00' });

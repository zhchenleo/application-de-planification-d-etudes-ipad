require('./commun')('parcours', async (p, ok, B) => {
  const S = (c) => p.evaluate(c => [...S[c].values()], c);
  await p.click('[data-n=import]'); await p.setInputFiles('#depot input', ['mon-agent.json', 'Plan de cours biologie.pdf', 'Notes membrane.docx'].map(f => `${B}/essais/${f}`));
  await p.waitForFunction(() => imports.length === 3 && imports.every(f => f.etat !== 'lecture'), null, { timeout: 15000 });
  const im = await p.evaluate(() => imports.map(f => [f.nom, f.etat, f.type, f.texte?.slice(0, 60), f.erreur])); ok('3 fichiers lus et classés', im.map(x => x[2]).join() === 'consignes,plan,cours' && im.every(x => x[1] === 'ok'), im);
  await p.screenshot({ path: B + '/vues/t-import.png' });
  await p.click('dialog [type=submit]'); await p.waitForSelector('text=Import terminé');
  ok('consignes extraites du JSON', (await p.evaluate(() => agent().consignes)).startsWith('Tu es un tuteur exigeant'));
  ok('2 cours enregistrés', (await S('documents')).length === 2);
  await p.click('dialog [type=submit]'); await p.waitForSelector('text=Matières trouvées'); await p.screenshot({ path: B + '/vues/t-matieres.png' });
  ok('le plan de cours est envoyé à l’agent', (await p.evaluate(() => __appels.at(-1))).includes('matrice mitochondriale'));
  await p.uncheck('.act >> nth=1 >> input'); await p.click('dialog [type=submit]'); await p.waitForTimeout(100);
  const ms = await S('matieres'); ok('seule la matière cochée est créée', ms.length === 1 && ms[0].sujets.length === 3 && ms[0].examHeure === '09:00', ms);
  await p.click('#rail [data-v=planning]'); await p.click('[data-n=dispos]'); await p.fill('#d-1-0-a', '21:00'); await p.click('dialog [type=submit]'); ok('plage inversée refusée', await p.isVisible('text=la fin doit venir après'));
  for (let j = 0; j < 7; j++) { await p.fill(`#d-${j}-0-a`, '08:00'); await p.fill(`#d-${j}-0-b`, '12:00'); await p.fill(`#d-${j}-1-a`, ''); await p.fill(`#d-${j}-1-b`, ''); } await p.click('dialog [type=submit]'); await p.waitForTimeout(80);
  ok('disponibilités enregistrées', await p.evaluate(() => dispos().jours[5][0][0] === '08:00' && !document.querySelector('#dlg').open));
  await p.click('[data-n=planifier]'); await p.click('dialog [type=submit]'); await p.waitForSelector('text=Proposition à valider');
  ok('rien n’est ajouté avant validation', (await S('seances')).length === 0); ok('doublons et créneaux inventés écartés', await p.locator('.act').count() === 4);
  await p.click('dialog [type=submit]'); await p.waitForTimeout(100); ok('4 séances appliquées', (await S('seances')).length === 4);
  await p.click('#toast button'); await p.waitForTimeout(100); ok('annulation', (await S('seances')).length === 0);
  await p.click('[data-n=planifier]'); await p.click('[data-a=planLocal]'); await p.click('dialog [type=submit]'); await p.waitForTimeout(100);
  const n = (await S('seances')).length; const conf = await p.evaluate(() => seances().filter(s => chevauche(s) || s.date >= S.matieres.get(s.matiere).examDate).length); ok(`plan sans agent : ${n} séances, aucun conflit`, n > 10 && conf === 0, { n, conf });
  await p.click('[data-n=planifier]'); ok('repartir de zéro proposé', await p.isChecked('[name=refaire]')); await p.click('[data-a=planLocal]'); await p.screenshot({ path: B + '/vues/t-refaire.png' }); await p.click('dialog [type=submit]'); await p.waitForTimeout(100); ok('remplacement complet', (await S('seances')).length === n && await p.evaluate(() => !seances().some(s => chevauche(s))));
  // discussion
  await p.click('#rail [data-v=agent]'); await p.fill('#compo-principal', 'Ajoute une séance demain'); await p.click('.compo [type=submit]'); await p.waitForSelector('.propo'); await p.screenshot({ path: B + '/vues/t-chat.png' });
  ok('contexte complet', await p.evaluate(() => { const a = __appels.at(-1); return ['tuteur exigeant', 'Biologie cellulaire', 'CRÉNEAUX LIBRES', "transport actif", 'Ajoute une séance demain'].every(x => a.includes(x)); }));
  ok('bloc technique masqué', !(await p.innerText('.messages')).includes('"op"')); ok('actions invalides écartées', (await p.innerText('.propo strong')).startsWith('1 séance'));
  ok('pas d’injection HTML', await p.evaluate(() => !window.__xss && !document.querySelector('.messages img')));
  await p.click('[data-a=examiner]'); await p.click('dialog [type=submit]'); await p.waitForTimeout(120); ok('proposition du chat appliquée', (await S('seances')).length === n + 1 && await p.evaluate(() => tours('principal').at(-1).etat === 'appliquee'));
  await p.click('#rail [data-v=agent]'); await p.evaluate(() => { __mode = 'limite'; }); await p.fill('#compo-principal', 'Encore'); await p.click('.compo [type=submit]'); await p.waitForSelector('.msg.erreur'); ok('limite expliquée', (await p.innerText('.msg.erreur')).includes('Limite d'));
  await p.evaluate(() => { __mode = 'ok'; }); await p.click('[data-a=reessayerFil]'); await p.waitForFunction(() => tours('principal').length === 4); ok('réessayer sans doublon', true);
  await p.evaluate(() => { __mode = 'lent'; }); await p.fill('#compo-principal', 'Long'); await p.click('.compo [type=submit]'); await p.click('[data-a=arreterFil]'); await p.waitForTimeout(80); ok('arrêt possible', await p.locator('[data-a=arreterFil]').count() === 0);
  // personnalisation, puis rechargement
  await p.click('.col-perso [data-o=perso]'); await p.fill('#agent-nom', 'Athéna'); await p.check('[name=ton][value=exigeant]'); await p.waitForTimeout(900); await p.reload(); await p.waitForTimeout(400);
  ok('tout est retrouvé après rechargement', await p.evaluate(() => agent().nom === 'Athéna' && agent().ton === 'exigeant' && S.seances.size > 10 && S.chats.size === 1 && magasin.mode === 'db'));
  ok('chemins privés', await p.evaluate(() => [...__docs.keys()].every(k => k.startsWith('data/users/u1/lists/'))));
  await p.click('#rail [data-v=planning]'); await p.click('[data-a=exporterICS]'); await p.waitForTimeout(100); const ics = await p.evaluate(() => __telecharges[0]); ok('fichier Calendrier', ics.filename.endsWith('.ics') && ics.data.startsWith('BEGIN:VCALENDAR\r\n') && ics.data.includes('SUMMARY:Examen : Biologie') && ics.data.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); require('fs').writeFileSync(B + '/essais/p.ics', ics.data);
});

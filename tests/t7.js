// Changement de nom (Étude → Pibble study) : rien de ce qui a été enregistré sous l'ancien nom ne se perd.
require('./commun')('nom', async (p, ok) => {
  await p.evaluate(() => { localStorage.clear(); const e = plus(auj(), 9);
    localStorage.setItem('etude.c.matieres', JSON.stringify({ m1: { id: 'm1', nom: 'Biologie', examDate: e, examHeure: '', difficulte: 3, objectifH: 5, teinte: 0, maitrise: 0, sujets: [] } }));
    localStorage.setItem('etude.t.d1', JSON.stringify('Texte du cours')); localStorage.setItem('etude.theme', '"sombre"'); });
  await p.reload(); await p.waitForTimeout(300);
  ok('mode local', await p.evaluate(() => magasin.mode === 'local')); ok('nouveau nom affiché', await p.title() === 'Pibble study');
  ok('anciennes données retrouvées', await p.evaluate(async () => S.matieres.get('m1')?.nom === 'Biologie' && await magasin.lireTexte('d1') === 'Texte du cours')); ok('ancien thème retrouvé', await p.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  await p.evaluate(() => magasin.modifier('matieres', 'm1', { nom: 'Biologie cellulaire' })); await p.waitForTimeout(100); ok('passage au nouveau nom à l’écriture', await p.evaluate(() => localStorage.getItem('etude.c.matieres') === null && localStorage.getItem('pibble-study.c.matieres').includes('cellulaire')));
  await p.reload(); await p.waitForTimeout(300); ok('données gardées après rechargement', await p.evaluate(() => S.matieres.get('m1')?.nom === 'Biologie cellulaire'));
  ok('espace plein : l’ancienne copie survit', await p.evaluate(() => { const v = Storage.prototype.setItem; localStorage.setItem('etude.essai', '1'); Storage.prototype.setItem = function (k, x) { if (k.startsWith('pibble')) throw new DOMException('plein', 'QuotaExceededError'); return v.call(this, k, x); }; const r = memoire.ecrire('essai', 2); Storage.prototype.setItem = v; return r === false && memoire.lire('essai') === 1; }));
  ok('sauvegardes des deux noms acceptées, les autres refusées', await p.evaluate(() => { const f = app => { try { return analyserSauvegarde(JSON.stringify({ app, donnees: { cartes: { c: { q: 'Q', r: 'R' } } } })).total === 1; } catch { return false; } }; return f('etude') && f('pibble-study') && !f('autre'); }));
  ok('séances déjà importées reconnues par Calendrier', await p.evaluate(() => /UID:ex-m1@etude/.test(versICS()) && /PRODID:-\/\/Pibble study/.test(versICS())));
}, { faux: false });

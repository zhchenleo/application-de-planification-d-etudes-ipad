// Captures sur iPad paysage/portrait et panneau étroit, avec un faux environnement Claude.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const R = require('path').join(__dirname, '..'), OUT = require('path').join(__dirname, 'vues'); fs.mkdirSync(OUT, { recursive: true });
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(R, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.existsSync(f) ? (r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'), r.end(fs.readFileSync(f))) : (r.statusCode = 404, r.end()); }).listen(8123 + (process.argv[2] || 'pay').charCodeAt(1) * 10 + (process.argv[2] || 'pay').charCodeAt(2));
(async () => {
  const b = await chromium.launch();
  for (const [nom, w, h] of [['pay', 1376, 1032], ['por', 1032, 1376], ['etr', 390, 800]].filter(x => !process.argv[2] || x[0] === process.argv[2])) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, locale: 'fr-CA', ignoreHTTPSErrors: true }); const err = [];
    p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
    const cap = n => p.screenshot({ path: `${OUT}/${nom}-${n}.png` });
    await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForTimeout(700); await cap('0-accueil');
    await p.click('[data-a=demo]'); await p.waitForTimeout(400); await cap('1-jour');
    for (const v of ['planning', 'matieres', 'lecons', 'qcm', 'cartes', 'agent']) { await p.click(`#rail [data-v=${v}]`); await p.waitForTimeout(250); if (v === 'cartes') await p.screenshot({ path: `${OUT}/${nom}-cartes-long.png`, fullPage: true }); await cap('2-' + v); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) err.push(`${v} déborde de ${o}px`); }
    for (const v of ['erreurs', 'bilan']) { await p.evaluate(v => aller(v), v); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${nom}-${v}.png`, fullPage: true }); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) err.push(`${v} déborde de ${o}px`); }
    await p.click('#rail [data-v=qcm]'); await p.click('.chap-t >> nth=0'); await p.waitForTimeout(150); await cap('q-chapitre'); await p.click('.actions-c [data-a=lancerJeu]'); await p.waitForTimeout(150); await cap('q-question'); { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) err.push(`QCM déborde de ${o}px`); } await p.click('[data-a=quitterJeu]');
    await p.click('#rail [data-v=jour]'); for (const n of ['niche', 'difficile']) { await p.click(`.etat-jour [data-n=${n}] >> nth=0`); await p.waitForTimeout(150); await cap('p-' + n); const o = await p.evaluate(() => { const d = document.querySelector('.corps-d'); return d.scrollWidth - d.clientWidth; }); if (o > 0) err.push(`${n} déborde de ${o}px`); await p.click('dialog [data-a=fermer]'); }
    await p.click('#rail [data-v=planning]'); await p.click('[data-n=planifier]'); await p.waitForTimeout(200); await cap('3-planifier'); await p.click('[data-a=planLocal]').catch(() => {}); await p.waitForTimeout(200); await cap('4-proposition'); await p.click('[data-a=fermer]');
    await p.click('[data-n=dispos]'); await p.waitForTimeout(150); await cap('5-dispos'); await p.click('[data-a=fermer]');
    await p.click('#rail [data-v=jour]'); await p.click('.seance [data-a=demarrer]'); await p.waitForTimeout(250); await p.click('[data-a=etapesSimples]'); await p.click('[data-a=minuterie]'); await p.waitForTimeout(1300); await cap('6-seance');
    await p.click('[data-p=tester]'); await p.waitForTimeout(100); await cap('7-tester'); if (await p.$('[data-a=quizSeance]')) { await p.click('[data-a=quizSeance]'); await p.waitForTimeout(100); await cap('8-quiz'); }
    await p.click('[data-n=bilan]'); await p.waitForTimeout(200); await cap('9-bilan');
    console.log(nom, err.length ? err : 'aucune erreur'); await p.close();
  }
  await b.close(); srv.close();
})();

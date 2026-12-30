const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), B = __dirname, T = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
module.exports = async (nom, f, { faux = true, w = 1376, h = 1032, horloge, init } = {}) => {
  const srv = http.createServer((q, r) => { const x = path.join(R, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.existsSync(x) ? (r.setHeader('content-type', T[x.split('.').pop()] || 'text/plain'), r.end(fs.readFileSync(x))) : (r.statusCode = 404, r.end()); }); await new Promise(o => srv.listen(0, o));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, ignoreHTTPSErrors: true, locale: 'fr-CA' }), p = await c.newPage(); p.setDefaultTimeout(5000);
  const err = []; let ko = 0; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  if (horloge) await p.clock.install({ time: new Date(horloge) });
  if (init) await p.addInitScript({ path: B + '/' + init });
  if (faux) await p.addInitScript({ path: B + '/faux.js' });
  const ok = (t, v, d = '') => { if (!v) ko++; console.log(`${v ? 'ok ' : 'KO '} [${nom}] ${t}${v ? '' : ' ' + JSON.stringify(d)}`); };
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(300);
  try { await f(p, ok, B); } catch (e) { ko++; console.log(`KO  [${nom}] interrompu : ${e.message.split('\n').slice(0, 4).join(' ')}`); await p.screenshot({ path: `${B}/vues/echec-${nom}.png` }); }
  ok('aucune erreur console', !err.length, err); await b.close(); srv.close(); process.exitCode = ko ? 1 : 0;
};

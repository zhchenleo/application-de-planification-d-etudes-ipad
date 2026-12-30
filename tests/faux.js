// Faux environnement Claude : base privée en mémoire, agent scénarisé, téléchargements.
window.__appels = []; window.__telecharges = []; window.__mode = 'ok';
(() => {
  const docs = new Map(Object.entries(JSON.parse(sessionStorage.getItem('fdb') || '{}'))), subs = [];
  window.__docs = docs;
  const garder = () => sessionStorage.setItem('fdb', JSON.stringify(Object.fromEntries(docs)));
  const snapCol = c => ({ docs: [...docs].filter(([k]) => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(([k, v]) => ({ id: k.split('/').pop(), exists: true, data: () => Object.freeze(structuredClone(v)) })), metadata: { fromCache: false } });
  const avertir = () => { garder(); subs.forEach(s => setTimeout(() => s.f(snapCol(s.c)), 5)); };
  const verif = p => { if (p.split('/').length % 2) throw new TypeError('parité ' + p); };
  const db = { collection: c => { if (c.split('/').length % 2 === 0) throw new TypeError('parité ' + c); return { doc: id => { const p = c + '/' + id; verif(p); return {
      set: async d => { if (JSON.stringify(d).length > 256 * 1024) throw { code: 'invalid_argument' }; docs.set(p, structuredClone(d)); avertir(); }, delete: async () => { docs.delete(p); avertir(); }, get: async () => ({ exists: docs.has(p), data: () => structuredClone(docs.get(p)) }) }; },
    onSnapshot: f => { const s = { c, f }; subs.push(s); setTimeout(() => f(snapCol(c)), 40); return () => {}; } }; } };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const texteDe = i => typeof i === 'string' ? i : i.map(t => t.content).join('\n');
  window.__options = [];
  const sample = async (i, o = {}) => {
    window.__options.push({ model: o.model, modelTier: o.modelTier }); window.__appels.push(texteDe(i)); await pause(60);
    if (window.__mode === 'limite') throw { code: 'rate_limited', message: 'x' };
    if (window.__mode === 'lent') await new Promise((_, ko) => o.signal.addEventListener('abort', () => ko({ code: 'cancelled' })));
    const d = new Date(); d.setDate(d.getDate() + 1); const j = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const mat = texteDe(i).match(/^(\w+) \| Biologie/m)?.[1];
    const t = `Je te propose **deux séances** <img src=x onerror="window.__xss=1">.\n\n- Membrane\n- Krebs\n\n\`\`\`proposition\n{"actions":[{"op":"ajouter","date":"${j}","debut":"07:00","duree":45,"matiere":"${mat}","sujet":"Membrane","objectif":"Schéma <b>commenté</b>"},{"op":"ajouter","date":"2020-01-01","debut":"07:00","duree":45,"matiere":"${mat}"},{"op":"supprimer","id":"inconnu"}]}\n\`\`\``;
    for (let n = 30; n < t.length + 30; n += 60) { o.onText?.({ text: t.slice(0, n), delta: '' }); await pause(15); }
    return { text: t, truncated: false, ...(window.__mode === 'autreModele' ? {} : { modelApplied: o.model }) };
  };
  sample.json = async (i, o = {}) => {
    const p = texteDe(i); window.__options.push({ model: o.model, modelTier: o.modelTier }); window.__appels.push(p); await pause(80);
    if (window.__mode === 'limite') throw { code: 'rate_limited', message: 'x' };
    if (window.__mode === 'lent') await new Promise((_, ko) => o.signal.addEventListener('abort', () => ko({ code: 'cancelled' })));
    if (p.includes('dresse la liste des matières')) { const d = new Date(); d.setDate(d.getDate() + 12); return [{ nom: 'Biologie cellulaire', examDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, examHeure: '9:00', lieu: 'B-204', sujets: ['Membrane', 'Respiration', 'Cycle cellulaire'] }, { nom: 'Philosophie', examDate: '', examHeure: '', lieu: '', sujets: ['Éthique'] }]; }
    if (p.includes('CRÉNEAUX (numéro')) { const id = p.match(/^(\w+) \| Biologie/m)[1]; return [0, 1, 2, 3, 3, 999].map(c => ({ creneau: c, matiere: id, sujet: 'Membrane', objectif: 'Objectif ' + c })); }
    if (p.includes('découpe cette séance')) return [{ titre: 'Relire', detail: 'Chapitre 2', minutes: 20, type: 'reviser' }, { titre: 'Exercices', detail: 'n° 4', minutes: 40, type: 'pratiquer' }];
    if (p.includes('cartes de révision')) { const ids = [...p.matchAll(/\(identifiant : (\w+)\)/g)].map(m => m[1]), out = [];
      for (const matiere of ids) for (const g of ['definition', 'qcm', 'ouverte']) { if (!p.includes(`« ${g} » :`) && g !== 'ouverte') continue; const b = { type: g, matiere, sujet: 'Membrane' };
        out.push(g === 'definition' ? { ...b, terme: 'Osmose ' + matiere, definition: 'Flux net d’eau <b>x</b>' } : g === 'qcm' ? { ...b, q: 'Quel transport consomme de l’ATP ?', choix: ['Diffusion', 'Actif', 'Osmose', 'Facilité'], bonne: 1, explication: 'Le transport actif.' } : { ...b, q: 'Compare les transports.', r: 'Passif : gradient. Actif : ATP.' }, g === 'qcm' ? { ...b, q: 'Définis <script>', choix: ['Bon', 'Mauvais'], bonne: 0, explication: '' } : { ...b, type: 'inconnu', q: 'x', r: 'y' }); }
      return out; }
    if (p.includes('corrige cette réponse')) return { verdict: 'difficile', reussi: ['Le gradient <img src=x onerror="window.__xss=1">'], manque: ["Le rôle de l'ATP"], conseil: 'Ajoute un exemple.' };
    throw { code: 'invalid_json' };
  };
  sample.limits = async () => ({});
  const caps = { db, user: { id: async () => 'u1' }, sample, downloads: { save: async x => { window.__telecharges.push(x); return { status: 'saved' }; } } };
  window.claude = { use: async n => { await pause(20); return caps[n] || null; } };
})();

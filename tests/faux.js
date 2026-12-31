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
    window.__options.push({ model: o.model, modelTier: o.modelTier, images: (o.images || []).map(b => ({ type: b.type, taille: b.size })) }); window.__appels.push(texteDe(i)); if (o.images?.length) window.__images = o.images; await pause(60);
    if (window.__mode === 'limite') throw { code: 'rate_limited', message: 'x' };
    if (window.__mode === 'lent') await new Promise((_, ko) => o.signal.aborted ? ko({ code: 'cancelled' }) : o.signal.addEventListener('abort', () => ko({ code: 'cancelled' })));
    const d = new Date(); d.setDate(d.getDate() + 1); const j = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (window.__mode === 'limiteLecon' && texteDe(i).includes('leçon guidée')) throw { code: 'rate_limited', message: 'x' };
    if (texteDe(i).includes('leçon guidée')) return window.__lecon(texteDe(i), o);
    if (/NOTION : nom de la notion/.test(texteDe(i))) return { text: 'NOTION : Gradient\n\nUne différence de **quantité** <img src=x onerror="window.__xss=1">', truncated: false, modelApplied: o.model };
    if (/mots courants|nouvel exemple/.test(texteDe(i))) { o.onText?.({ text: 'Imagine une', delta: '' }); await pause(30); return { text: 'Imagine une **porte** <img src=x onerror="window.__xss=1">.', truncated: false, modelApplied: o.model }; }
    if (/le mot de fin de semaine/.test(texteDe(i))) { o.onText?.({ text: '**Ce qui avance** : Krebs', delta: '' }); await pause(250); if (o.signal?.aborted) throw { code: 'cancelled' }; return { text: '**Ce qui avance** : Krebs <img src=x onerror="window.__xss=1">.\n\n**Pour la suite** : une leçon.', truncated: false, modelApplied: o.model }; }
    if (/transcris fidèlement/.test(texteDe(i))) { if (window.__mode === 'vide') return { text: 'RIEN', truncated: false }; const n = window.__lots = (window.__lots || 0) + 1; return { text: `TITRE : « Biologie 2.1 La membrane »\n\n# Page ${n} <b>x</b>\nBicouche lipidique`, truncated: false }; }
    /* QCM dans la discussion : une question abîmée, une bonne réponse en lettre, du HTML hostile. */
    const der = Array.isArray(i) ? i.at(-1).content : '';
    if (/QCM/.test(der)) {
      const id = texteDe(i).match(/^(\w+) \| Biologie/m)?.[1], q = (n, bonne) => `{"q":"Question ${n} <img src=x onerror=\\"window.__xss=1\\">","choix":["Bon ${n}","Faux A${n}","Faux B${n}","Faux C${n}"],"bonne":${bonne},"explication":"Parce que **${n}**."}`;
      const t = `Voici ton QCM.\n\n\`\`\`qcm\n{"titre":"Membrane <b>1</b>","matiere":"${window.__sansMatiere ? '' : id}","sujet":"Membrane","questions":[${q(1, 0)},{"q":"Abîmée","choix":["seul"],"bonne":3},${q(2, '"A"')},\n${q(3, 0)}${window.__mode === 'coupe' ? ',{"q":"Coup' : ']}\n```'}`;
      for (let n = 30; n < t.length + 30; n += 60) { if (o.signal?.aborted) throw { code: 'cancelled' }; o.onText?.({ text: t.slice(0, n), delta: '' }); await pause(window.__lenteur || 5); }
      return { text: t, truncated: window.__mode === 'coupe', modelApplied: o.model };
    }
    /* Résumé express, écrit au fil de l'eau. */
    if (/écris la fiche express/.test(texteDe(i))) { const nom = texteDe(i).match(/chapitre « (.+?) »/)[1]; o.onText?.({ text: '### À savoir\n- **Début**', delta: '' }); await pause(window.__lenteur || 40); if (o.signal?.aborted) throw { code: 'cancelled' }; return { text: `### À savoir\n- **Idée** de ${nom} <img src=x onerror="window.__xss=1">\n\n### Formules\n| Formule | Sens |\n|---|---|\n| E = h·f | énergie (J) |`, truncated: false, modelApplied: o.model }; }
    /* Un agent qui oublie le bloc et écrit ses questions en texte. */
    if (/lettres/.test(der)) { const t = "Je ne peux pas afficher de boutons, réponds par lettres.\n\n**1.** Quels organites ont de l'ADN ?\nA. Noyau\nB. Mitochondrie\nC. Ribosome\n\n**2.** Quelle est l'unité du flux ?\nA. Mole\nB. Joule\nC. mol/s"; o.onText?.({ text: t, delta: '' }); await pause(20); return { text: t, truncated: false, modelApplied: o.model }; }
    const mat = texteDe(i).match(/^(\w+) \| Biologie/m)?.[1];
    const t = `Je te propose **deux séances** <img src=x onerror="window.__xss=1">.\n\n- Membrane\n- Krebs\n\n\`\`\`proposition\n{"actions":[{"op":"ajouter","date":"${j}","debut":"07:00","duree":45,"matiere":"${mat}","sujet":"Membrane","objectif":"Schéma <b>commenté</b>"},{"op":"ajouter","date":"2020-01-01","debut":"07:00","duree":45,"matiere":"${mat}"},{"op":"supprimer","id":"inconnu"}]}\n\`\`\``;
    for (let n = 30; n < t.length + 30; n += 60) { o.onText?.({ text: t.slice(0, n), delta: '' }); await pause(15); }
    return { text: t, truncated: false, ...(window.__mode === 'autreModele' ? {} : { modelApplied: o.model }) };
  };
  /* Leçon écrite ligne par ligne, avec les défauts qu'un agent peut commettre : bloc de code, saut de ligne brut, barre oblique isolée, objet illisible. */
  window.__lecon = async (p, o) => {
    const suite = p.match(/à partir de l'étape (\d)/)?.[1], q = (n, ouv) => ouv ? `{"type":"ouverte","q":"Explique ${n}","attendu":"Parce que ${n}"}` : `{"type":"qcm","q":"Question ${n} <b>?</b>","choix":["Bon ${n}","Faux A","Faux B","Faux C"],"bonne":0,"explication":"Car ${n}."}`;
    const e = (n, ouv) => `{"titre":"Étape ${n}","texte":"Idée ${n} <img src=x onerror=\\"window.__xss=1\\">\nseconde ligne \\(x","exemple":"Exemple ${n}","exemple_du_cours":${n === 1},"ajout":"${n === 2 ? 'Hors cours' : ''}","source":"${n === 1 ? 'Notes bio' : 'Inventé'}","question":${q(n, ouv)}}`;
    const lignes = suite ? [e(3), '{"cartes":[{"type":"definition","terme":"Osmose","definition":"Flux d’eau"},{"type":"inconnu"},{"type":"qcm","q":"Q ?","choix":["a","b"],"bonne":1,"explication":""}]}']
      : ['Voici :\n```json', '{"plan":["Étape 1","Étape 2","Étape 3"],"objectif":"Tu sauras <b>tout</b>"}', e(1), '{"titre":"abîmée", oups}', e(2, true), ...(window.__mode === 'coupe' ? [e(3).slice(0, 60)] : [e(3), '{"cartes":[{"type":"definition","terme":"Osmose","definition":"Flux d’eau"},{"type":"inconnu"},{"type":"qcm","q":"Q ?","choix":["a","b"],"bonne":1,"explication":""}]}', '```'])];
    let t = '', faites = 0;      // __tenir : nombre de lignes à écrire avant d'attendre
    for (const l of lignes) { while (window.__tenir && faites >= window.__tenir) { if (o.signal?.aborted) throw { code: 'cancelled' }; await pause(15); } faites++; for (let k = 0; k < l.length; k += 90) { if (o.signal?.aborted) throw { code: 'cancelled' }; t += l.slice(k, k + 90); o.onText?.({ text: t, delta: '' }); await pause(window.__lenteur || 4); } t += '\n'; }
    return { text: t, truncated: window.__mode === 'coupe', modelApplied: o.model };
  };
  sample.json = async (i, o = {}) => {
    const p = texteDe(i); window.__options.push({ model: o.model, modelTier: o.modelTier }); window.__appels.push(p); await pause(80);
    if (window.__mode === 'limite') throw { code: 'rate_limited', message: 'x' };
    if (window.__mode === 'lent') await new Promise((_, ko) => o.signal.aborted ? ko({ code: 'cancelled' }) : o.signal.addEventListener('abort', () => ko({ code: 'cancelled' })));
    if (p.includes('dresse la liste des matières')) { const d = new Date(); d.setDate(d.getDate() + 12); return [{ nom: 'Biologie cellulaire', examDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, examHeure: '9:00', lieu: 'B-204', sujets: ['Membrane', 'Respiration', 'Cycle cellulaire'] }, { nom: 'Philosophie', examDate: '', examHeure: '', lieu: '', sujets: ['Éthique'] }]; }
    if (p.includes('recopie-les mot pour mot dans la forme')) return window.__mode === 'correction' ? { intro: '', questions: [] } : { intro: 'Voici ton QCM.', titre: 'Cellule', matiere: p.match(/^(\w+) \| Biologie/m)?.[1] || '', sujet: 'Membrane', questions: [{ q: "Quels organites ont de l'ADN ?", choix: ['Noyau', 'Mitochondrie', 'Ribosome'], bonnes: [0, 1], explication: 'Le ribosome est fait d’ARN.' }, { q: "Quelle est l'unité du flux ?", choix: ['Mole', 'Joule', 'mol/s'], bonnes: [2], explication: 'Une quantité par seconde.' }] };
    if (p.includes('questions nouvelles sur ce chapitre')) return [{ q: 'Nouvelle <b>A</b> ?', choix: ['Oui 1', 'Oui 2', 'Non 1', 'Non 2'], bonnes: [0, 1], explication: 'Car **oui**.' }, { q: 'Hors limites ?', choix: ['a', 'b'], bonnes: [0, 7], explication: '' }, { q: 'Nouvelle B ?', choix: ['Non', 'Oui', 'Jamais'], bonnes: [1], explication: 'Car oui.' }];
    if (p.includes('recopie chaque question à choix')) return [{ chapitre: 'Génétique', q: "Quelle base se trouve seulement dans l'ARN ?", choix: ['Adénine', 'Uracile', 'Guanine'], bonnes: [1], explication: 'L’uracile remplace la thymine.', officiel: false }, { chapitre: 'Génétique', q: 'Question inventée sur les volcans islandais ?', choix: ['Basalte', 'Granite'], bonnes: [0], explication: '', officiel: true }];
    if (p.includes('CRÉNEAUX (numéro')) { const id = p.match(/^(\w+) \| Biologie/m)[1]; return [0, 1, 2, 3, 3, 999].map(c => ({ creneau: c, matiere: id, sujet: 'Membrane', objectif: 'Objectif ' + c })); }
    if (p.includes('découpe cette séance')) return [{ titre: 'Relire', detail: 'Chapitre 2', minutes: 20, type: 'reviser' }, { titre: 'Exercices', detail: 'n° 4', minutes: 40, type: 'pratiquer' }];
    if (p.includes('cartes de révision')) { const ids = [...p.matchAll(/\(identifiant : (\w+)\)/g)].map(m => m[1]), out = [];
      for (const matiere of ids) for (const g of ['definition', 'qcm', 'ouverte']) { if (!p.includes(`« ${g} » :`) && g !== 'ouverte') continue; const b = { type: g, matiere, sujet: 'Membrane' };
        out.push(g === 'definition' ? { ...b, terme: 'Osmose ' + matiere, definition: 'Flux net d’eau <b>x</b>' } : g === 'qcm' ? { ...b, q: 'Quel transport consomme de l’ATP ?', choix: ['Diffusion', 'Actif', 'Osmose', 'Facilité'], bonne: 1, explication: 'Le transport actif.' } : { ...b, q: 'Compare les transports.', r: 'Passif : gradient. Actif : ATP.' }, g === 'qcm' ? { ...b, q: 'Définis <script>', choix: ['Bon', 'Mauvais'], bonne: 0, explication: '' } : { ...b, type: 'inconnu', q: 'x', r: 'y' }); }
      return out; }
    if (p.includes('dans un schéma simple')) return window.__schema || { forme: 'suite', titre: 'Suite', blocs: [{ nom: 'A <img src=x onerror="window.__xss=1">', detail: 'a', lien: 'donne' }, { nom: 'B', detail: 'b' }] };
    if (p.includes("a compris l'idée de cette étape")) return { verdict: p.includes('<<<\nbonne') ? 'acquis' : 'difficile', retour: 'Retour <img src=x onerror="window.__xss=1">', manque: ['La cause'] };
    if (p.includes("il n'a pas encore compris")) return { texte: 'Autre angle', question: { type: 'qcm', q: 'Nouvelle question', choix: ['Oui', 'Non'], bonne: 0, explication: 'Voilà.' } };
    if (p.includes('corrige cette réponse')) return { verdict: 'difficile', reussi: ['Le gradient <img src=x onerror="window.__xss=1">'], manque: ["Le rôle de l'ATP"], conseil: 'Ajoute un exemple.', cause: 'methode' };
    /* Reprises : causes et questions, avec un genre illisible, une cause inconnue et un numéro hors liste. */
    if (p.includes('prépare la reprise de ces')) return [...p.matchAll(/^ERREUR (\d+)\./gm)].map(m => ({ n: +m[1], cause: +m[1] === 2 ? 'inventée' : 'confusion', pourquoi: 'Tu as pris <img src=x onerror="window.__xss=1"> pour autre chose.', attendu: 'La bonne idée.', questions: [+m[1] === 2 ? { type: 'qcm', q: 'Abîmée', choix: ['seul'], bonne: 4 } : { type: 'qcm', q: 'Autre angle ' + m[1] + ' <b>?</b>', choix: ['Juste', 'Faux 1', 'Faux 2', 'Faux 3'], bonne: 0, explication: 'Parce que.' }, { type: 'ouverte', q: 'Explique autrement ' + m[1], attendu: 'Attendu ' + m[1] }] })).concat({ n: 99, cause: 'oubli', questions: [] });
    throw { code: 'invalid_json' };
  };
  sample.limits = async () => window.__sansImages ? {} : { images: { maxCount: 4, maxInputBytes: 2e7, mediaTypes: ['image/jpeg'] } };
  window.__fichiers = new Map(Object.entries(JSON.parse(sessionStorage.getItem('fichiers') || '{}')));
  const noter = () => sessionStorage.setItem('fichiers', JSON.stringify(Object.fromEntries(window.__fichiers)));
  const assets = { upload: async b => { await pause(40); if (window.__plein) throw { code: 'quota_or_state', message: 'x' }; const id = 'a' + Math.random().toString(36).slice(2); window.__fichiers.set(id, b.size); noter(); return { id, url: '/_blob/' + id, sizeBytes: b.size, contentType: b.type }; }, delete: async id => { const deleted = window.__fichiers.delete(id); noter(); return { deleted }; } };
  const caps = { db, user: { id: async () => 'u1' }, sample, downloads: { save: async x => { window.__telecharges.push(x); return { status: 'saved' }; } }, dictation: window.__dictee, assets };
  window.claude = { use: async n => { await pause(20); return caps[n] || null; } };
})();

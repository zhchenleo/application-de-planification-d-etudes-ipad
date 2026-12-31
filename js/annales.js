'use strict';
/* Lecture des anciens examens : les questions du prof sont reprises mot pour mot, dans leur ordre, avec leur corrigé.
   Tout se fait sur l'appareil, sans l'agent : rien n'est reformulé. Une question qui n'est pas un QCM (association, classement, réponse rédigée) est laissée de côté et comptée. */

/* ---------- Exposants perdus par les PDF : « 6,64 × 10−20 J » redevient « 6,64 × 10⁻²⁰ J » ---------- */
const HAUTS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '−': '⁻', '–': '⁻' };
const enHaut = t => [...t].map(c => HAUTS[c] || c).join('');
const VARIABLES = ['x', 't', 'q', 'r', 'd', 'ω'];      // « x2 » est un carré, sauf si le texte parle aussi de « x1 »
function exposants(t) {
  const carres = VARIABLES.filter(v => !new RegExp(`(?<!\\p{L})${v}[01](?!\\d)`, 'u').test(t)).join('');
  if (carres) t = t.replace(new RegExp(`(?<!\\p{L})([${carres}])([2-6])(?![\\p{L}\\d]*\\d)(?!\\p{L})`, 'gu'), (_, v, n) => v + enHaut(n));
  return t.replace(/([)\]])([23])(?![\w.,)])/g, (_, a, n) => a + enHaut(n))
    .replace(/(^|[\s\d/·(])(h|min|mol|L|kg)([−-][123])(?![\w])/g, (_, a, u, n) => a + u + enHaut(n)).replace(/\b10−(\d{1,2})(?![\d,.]\d)/g, (_, n) => '10⁻' + enHaut(n))
    .replace(/([×·=]\s?)10([-–])(\d{1,2})(?!\d|,\d)/g, (_, a, s, n) => a + '10⁻' + enHaut(n))
    .replace(/([×·]\s?)10([1-9]\d?)(?!\d|[.,]\d)/g, (_, a, n) => a + '10' + enHaut(n))
    .replace(/(^|[\s\d/·(])(km|cm|mm|µm|μm|nm|dm|m|s)([−-]?[23])(?![\w])/g, (_, a, u, n) => a + u + enHaut(n))
    .replace(/(?<!\w)(1\s?\/\s?)([a-zλ])([2-6])(?!\w)/g, (_, a, v, n) => a + v + enHaut(n));
}

/* ---------- Énoncé ---------- */
const PIED = /\bpage\s+\d+\s*(?:\/|sur|de)\s*\d+\s*$/i;
const lignesUtiles = t => t.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && !PIED.test(l) && !/^\d{1,3}$/.test(l));
const HORS_QCM = /\b(?:associez|associer|reliez|classez|classer|ordonnez|remettez .{0,30}ordre|notez la lettre|notez les lettres)\b/i;
const TITRE_PARTIE = /^(?:(\d{1,2}|[IVX]{1,5})\s*[.)]\s+|(?:chapitre|partie|section|thème)\s+[\dIVX]+\s*[.:–-]?\s*)(\p{Lu}.{2,90})$/iu;

/* Les choix peuvent être sur une ligne chacun ou sur deux colonnes : on suit les lettres, pas la mise en page. */
function couperChoix(lignes, debutLettre = 'A') {
  const texte = lignes.join('\n'), reperes = [], majuscule = debutLettre === 'A', re = majuscule ? /(^|\s)([A-H])\s?[.)]\s+(?=\S)/g : /(^|\s)([a-h])\s?[.)]\s+(?=\S)/g;
  for (let m; (m = re.exec(texte));) { reperes.push({ l: m[2].toUpperCase().charCodeAt(0) - 65, i: m.index + m[1].length, f: re.lastIndex, ligne: !m[1] || m[1] === '\n' }); re.lastIndex--; }
  const pris = new Map(); let depart = reperes.findIndex(r => r.l === 0 && r.ligne);
  if (depart < 0) return null;
  for (const r of reperes.slice(depart)) { const a = pris.get(r.l); if (!a || (r.ligne && !a.ligne)) pris.set(r.l, r); }
  while (pris.size && !Array.from({ length: pris.size }, (_, k) => pris.has(k)).every(Boolean)) pris.delete(Math.max(...pris.keys()));
  if (pris.size < 2) return null;
  const ordre = [...pris.values()].sort((a, b) => a.i - b.i), choix = [];
  ordre.forEach((r, k) => { choix[r.l] = texte.slice(r.f, ordre[k + 1]?.i ?? texte.length).replace(/\s+/g, ' ').trim(); });
  return choix.every(Boolean) ? { avant: texte.slice(0, ordre[0].i).replace(/\s+/g, ' ').trim(), choix } : null;
}

const REPONSE_LIGNE = /^(?:bonnes?\s+)?r[ée]ponses?(?:\s+(?:correctes?|exactes?|attendues?))?\s*:\s*([A-Ha-h](?:\s*(?:,|;|et|\/|-|–|\+)?\s*[A-Ha-h])*)(?=$|[\s.;:,(])\s*[.:–-]?\s*(.*)$/i;
const lettres = t => [...new Set((t.toUpperCase().replace(/ET/g, ' ').match(/[A-H]/g) || []).map(c => c.charCodeAt(0) - 65))].sort((a, b) => a - b);

function lireExamen(texte) {
  const l = lignesUtiles(texte), essai = (re, avecPoint) => {
    const parties = []; let partie = null, q = null, dernier = 0, vusParties = 0;
    const clore = () => { if (q) { partie ??= parties[parties.push({ nom: '', questions: [] }) - 1]; partie.questions.push(q); q = null; } };
    for (let i = 0; i < l.length; i++) {
      const m = l[i].match(re), n = m && +m[1];
      if (m && n > dernier && n <= dernier + 6 && (!avecPoint || l.slice(i + 1, i + 9).some(x => /^[Aa]\s?[.)]\s/.test(x)))) { clore(); dernier = n; q = { n, l: [m[2]] }; continue; }
      const p = l[i].match(TITRE_PARTIE), suite = l[i + 1] || '';
      if (p && re.test(suite) && (!p[1] || !/^\d/.test(p[1]) || +p[1] === vusParties + 1)) { clore(); vusParties++; partie = parties[parties.push({ nom: p[2].replace(/\s*\(\d+ points?\)\s*$/i, '').trim(), questions: [] }) - 1]; continue; }
      q?.l.push(l[i]);
    }
    clore(); return parties;
  };
  let parties = essai(/^(?:question|q)\s*n?°?\s*(\d{1,3})\s*[.:)–-]?\s*(.*)$/i, false);
  if (parties.reduce((n, p) => n + p.questions.length, 0) < 3) parties = essai(/^(\d{1,3})\s*[.)–-]\s+(.*)$/, true);
  let autres = 0, base = null;      // l'énoncé auquel renvoie « Même fonction… »
  for (const p of parties) p.questions = p.questions.map(({ n, l }) => {
    const renvoi = /^(?:avec |dans |pour )?(?:la |le |les )?mêmes?\b/i.test(l.join(' ').trim()) && base; if (!renvoi) base = { n, t: l.join(' ') };
    const k = l.findIndex(x => REPONSE_LIGNE.test(x)), rep = k >= 0 ? l[k].match(REPONSE_LIGNE) : null, corps = k >= 0 ? l.slice(0, k) : l, c = couperChoix(corps) || couperChoix(corps, 'a');
    if (!c || !c.avant || HORS_QCM.test(c.avant)) { autres++; return null; }
    return { n, q: exposants(c.avant), choix: c.choix.map(exposants), ...(renvoi ? { ctx: exposants((couperChoix(renvoi.t.split('\n'))?.avant || renvoi.t).slice(0, 600)) } : {}), ...(rep ? { bonnes: lettres(rep[1]).filter(x => x < c.choix.length), r: exposants([rep[2], ...l.slice(k + 1)].join(' ').replace(/^(?:explication|justification)\s*:\s*/i, '').trim()) } : {}) };
  }).filter(Boolean);
  /* Certains profs indiquent le nombre de bonnes réponses : on le fait alors pour tout l'examen. */
  return { parties: parties.filter(p => p.questions.length), autres, nombre: (texte.match(/\(\s*\d\s*(?:bonnes?\s+)?r[ée]ponses?(?:\s+(?:correctes?|exactes?))?\s*\)/gi) || []).length > 1 };
}

/* ---------- Corrigé : « 2 B – C explication… » ---------- */
function lireCorrige(texte) {
  const rep = new Map(), doute = /\*\s*=\s*pas de correction officielle/i.test(texte); let dernier = 0, q = null;
  for (const brut of texte.split('\n')) {
    const l = brut.replace(/\s+/g, ' ').trim(); if (!l) continue;
    if (PIED.test(l)) { if (q) q.pied = true; continue; }
    const m = l.match(/^(?:question\s*|q\s*)?(\d{1,3})\s*[.:)–-]?\s+(.+)$/i), n = m && +m[1];
    const titre = /^\d{1,2}\.\s+\p{Lu}[\p{L}'’,-]/u.test(l);      // « 2. Diffusion, osmose… » est un titre, « 2. B » une réponse
    if (m && n === dernier + 1 && !titre) {
      dernier = n; const r = m[2].match(/^([A-H](?:\s*(?:,|;|et|\/|-|–|—|\+)\s*[A-H])*)(?![\p{L}\d'’])\s*(\*)?\s*[.:–-]?\s*(.*)$/u);
      q = r ? { bonnes: lettres(r[1]), croissant: (r[1].match(/[A-H]/g) || []).every((c, k, a) => !k || c > a[k - 1]), doute: doute && !!r[2], t: [r[3]] } : { t: [] };
      rep.set(n, q); continue;
    }
    if (titre || /^à (?:corriger|revoir|retenir)\b/i.test(l) || q?.pied && !/^\d/.test(l) && /^\p{Lu}/u.test(l)) { q = null; continue; }
    q?.t.push(l);
  }
  for (const x of rep.values()) x.r = exposants(x.t.join(' ').trim());
  return rep;
}

/* ---------- Un examen et son corrigé ---------- */
const MOTS_VIDES = new Set(['examen', 'exam', 'blanc', 'corrige', 'corriges', 'corr', 'correction', 'solution', 'solutions', 'solutionnaire', 'reponse', 'reponses', 'pdf', 'copie', 'final', 'questions', 'qcm', 'avec', 'sans', 'cours', 'chapitre', 'partie', 'introduction', 'notions', 'dans', 'pour', 'leur', 'leurs', 'des', 'les', 'une', 'aux', 'par', 'sur', 'type']);
const sansAccent = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cleTitre = t => (sansAccent(t).replace(/_[0-9a-f]{20,}/g, '').match(/[a-z0-9]{3,}/g) || []).filter(m => !MOTS_VIDES.has(m)).sort().join(' ');
const estCorrige = (titre, texte) => /corrig|correction|solution|r[ée]ponses/i.test(titre) || /^\s*corrig[ée]/i.test(texte);
const titrePropre = t => String(t).replace(/_[0-9a-f]{20,}$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();

/* Retourne les parties de l'examen avec leurs questions corrigées. « manque » compte les QCM dont la réponse n'est pas connue. */
function questionsDExamen(texte, corrige = '') {
  const e = lireExamen(texte), c = corrige ? lireCorrige(corrige) : new Map(); let manque = 0, autres = e.autres;
  const parties = e.parties.map(p => ({ nom: p.nom, questions: p.questions.map(x => {
    const s = c.get(x.n), bonnes = x.bonnes?.length ? x.bonnes : s?.croissant ? s.bonnes.filter(k => k < x.choix.length) : [];
    if (!bonnes.length || (s?.bonnes && !x.bonnes?.length && bonnes.length !== s.bonnes.length)) { c.size ? autres++ : manque++; return null; }
    return { n: x.n, q: x.q.slice(0, 1500), choix: x.choix.slice(0, 8).map(t => t.slice(0, 500)), bonnes, r: (x.r || s?.r || '').slice(0, 1500), ...(x.ctx ? { ctx: x.ctx } : {}), ...(e.nombre ? { nb: true } : {}), ...(s?.doute ? { doute: true } : {}) };
  }).filter(Boolean) })).filter(p => p.questions.length);
  return { parties, autres, manque, total: parties.reduce((n, p) => n + p.questions.length, 0) };
}

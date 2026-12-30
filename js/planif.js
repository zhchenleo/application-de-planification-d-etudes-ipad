'use strict';
/* Planificateur : l'application calcule les créneaux libres (aucun conflit possible),
   l'agent ne fait que les remplir. Sans agent, une répartition locale prend le relais. */

function creneaux(de, a, occupees = seances(), reglages = dispos()) {
  const out = [], { duree, pause, maxJour } = reglages;
  for (let j = de; j <= a; j = plus(j, 1)) {
    const duJour = occupees.filter(s => s.date === j);
    const pris = duJour.map(s => [enMin(s.debut), finDe(s)]);
    for (const m of matieres()) if (m.examDate === j) pris.push(heureValide(m.examHeure) ? [enMin(m.examHeure) - 60, enMin(m.examHeure) + 180] : [0, 1440]);
    let total = duJour.reduce((t, s) => t + s.duree, 0);
    for (const [x, y] of reglages.jours[jour(j).getDay()] || []) {
      let t = enMin(x);
      if (j === auj()) t = Math.max(t, Math.ceil((maintenantMin() + 5) / 15) * 15);
      while (t + duree <= enMin(y) && total + duree <= maxJour) {
        const c = pris.find(([p, q]) => t < q && t + duree > p);
        if (c) { t = c[1] + pause; continue; }
        out.push({ date: j, debut: enHeure(t), duree });
        total += duree; t += duree + pause;
      }
    }
  }
  return out;
}

const passable = (m, date) => m.examDate && date < m.examDate;

function repartir(slots) {
  const donne = {}, tours = {}, actions = [];
  let avant = null;
  for (const c of slots) {
    let choix = null, max = 0;
    for (const m of examens()) {
      if (!passable(m, c.date)) continue;
      const reste = ecart(c.date, m.examDate);
      let score = (m.difficulte || 3) * (6 - (maitriseDe(m) || 2)) / (1 + (donne[m.id] || 0)) * (1 + 5 / (reste + 1));
      if (reste === 1) score *= 4;
      if (avant?.date === c.date && avant.matiere === m.id) score *= .45;
      if (score > max) { max = score; choix = m; }
    }
    if (!choix) continue;
    donne[choix.id] = (donne[choix.id] || 0) + 1;
    const sujets = [...(choix.sujets || [])].sort((a, b) => (a.maitrise || 0) - (b.maitrise || 0));
    const k = tours[choix.id] = (tours[choix.id] ?? -1) + 1;
    const sujet = sujets.length ? sujets[k % sujets.length].nom : '';
    const reste = ecart(c.date, choix.examDate), cible = sujet || choix.nom;
    const objectif = reste <= 1 ? 'Révision finale et points fragiles' : reste <= 4 ? `Examen blanc : ${cible}`
      : k < Math.max(1, sujets.length) ? `Comprendre et résumer : ${cible}` : `S'exercer : ${cible}`;
    actions.push({ op: 'ajouter', ...c, matiere: choix.id, sujet: reste <= 1 ? '' : sujet, objectif });
    avant = actions.at(-1);
  }
  return actions;
}

/* Replace les séances manquées dans les prochains créneaux libres, avant l'examen concerné. */
function replacerManquees() {
  const ratees = seances().filter(s => etatDe(s) === 'manquee');
  const fin = examens().at(-1)?.examDate || plus(auj(), 14);
  const libres = creneaux(auj(), fin, seances().filter(s => etatDe(s) !== 'manquee')), actions = [];
  let perdues = 0;
  for (const s of ratees) {
    const m = S.matieres.get(s.matiere);
    if (m?.examDate && m.examDate < auj()) { perdues++; continue; }
    const i = libres.findIndex(c => !m?.examDate || passable(m, c.date));
    if (i < 0) { perdues++; continue; }
    const [c] = libres.splice(i, 1);
    actions.push({ op: 'deplacer', id: s.id, date: c.date, debut: c.debut, duree: Math.min(s.duree, c.duree) });
  }
  return { actions, perdues };
}

/* Trouve un créneau confortable le lendemain pour reporter une séance sans culpabilité.
   Comme pour le reste du planning, une séance ne se place jamais le jour de son examen ni après. */
function reportable(s) { const m = S.matieres.get(s.matiere); return !m?.examDate || passable(m, plus(auj(), 1)); }
function creneauDemain(s) {
  if (!reportable(s)) return null;
  const demain = plus(auj(), 1), autres = seances().filter(x => x.id !== s.id);
  const libre = creneaux(demain, demain, autres, { ...dispos(), duree: s.duree })[0];
  return libre ? { date: demain, debut: libre.debut } : { date: demain, debut: s.debut };
}

/* Garde seulement les actions réalisables, quelle que soit leur origine (l'agent peut se tromper). */
function nettoyerActions(liste) {
  const out = [];
  for (const a of Array.isArray(liste) ? liste : []) {
    if (!a || typeof a !== 'object') continue;
    const d = borne(Math.round(+a.duree / 5) * 5 || dispos().duree, 15, 240), heure = heureValide(a.debut) ? enHeure(enMin(a.debut)) : null;
    if (a.op === 'supprimer' && S.seances.has(a.id)) out.push({ op: 'supprimer', id: a.id });
    if (a.op === 'deplacer' && S.seances.has(a.id) && S.seances.get(a.id).etat !== 'faite' && dateValide(a.date) && a.date >= auj() && heure)
      out.push({ op: 'deplacer', id: a.id, date: a.date, debut: heure, duree: +a.duree ? d : S.seances.get(a.id).duree });
    if (a.op === 'ajouter' && dateValide(a.date) && a.date >= auj() && heure && S.matieres.has(a.matiere))
      out.push({ op: 'ajouter', date: a.date, debut: heure, duree: d, matiere: a.matiere, sujet: String(a.sujet || '').slice(0, 120), objectif: String(a.objectif || '').slice(0, 240) });
    if (a.op === 'matiere' && String(a.nom || '').trim())
      out.push({ op: 'matiere', nom: String(a.nom).trim().slice(0, 80), examDate: dateValide(a.examDate) ? a.examDate : '', examHeure: heureValide(a.examHeure) ? enHeure(enMin(a.examHeure)) : '', lieu: String(a.lieu || '').slice(0, 80), sujets: (Array.isArray(a.sujets) ? a.sujets : []).map(x => String(x).trim().slice(0, 120)).filter(Boolean).slice(0, 40) });
  }
  return out;
}

function chevauche(a, sauf = []) {
  const x = enMin(a.debut), y = x + a.duree;
  return seances().find(s => s.id !== a.id && !sauf.includes(s.id) && s.date === a.date && x < finDe(s) && y > enMin(s.debut));
}

/* Applique des actions validées et retourne la fonction qui les annule. */
function appliquer(actions) {
  const retour = [], noter = (c, id) => { const v = S[c].get(id); retour.push(() => v ? magasin.ecrire(c, id, v) : magasin.effacer(c, id)); };
  for (const a of actions) {
    if (a.op === 'vider') for (const id of a.ids) if (S.seances.has(id)) { noter('seances', id); magasin.effacer('seances', id); }
    if (a.op === 'ajouter') {
      const id = nouvelId(); noter('seances', id);
      magasin.ecrire('seances', id, { date: a.date, debut: a.debut, duree: a.duree, matiere: a.matiere, sujet: a.sujet, objectif: a.objectif, etat: 'prevue', etapes: [], notes: '' });
    }
    if (a.op === 'deplacer') { noter('seances', a.id); magasin.modifier('seances', a.id, { date: a.date, debut: a.debut, duree: a.duree }); }
    if (a.op === 'supprimer') { noter('seances', a.id); magasin.effacer('seances', a.id); }
    if (a.op === 'matiere') {
      const la = matieres().find(m => m.nom.toLowerCase() === a.nom.toLowerCase()), id = la?.id || nouvelId();
      noter('matieres', id);
      const connus = new Set((la?.sujets || []).map(s => s.nom.toLowerCase()));
      magasin.ecrire('matieres', id, {
        difficulte: 3, objectifH: 15, teinte: prochaineTeinte(), notes: '', maitrise: 0, ...la, nom: la?.nom || a.nom,
        examDate: a.examDate || la?.examDate || '', examHeure: a.examHeure || la?.examHeure || '', lieu: a.lieu || la?.lieu || '',
        sujets: [...(la?.sujets || []), ...a.sujets.filter(s => !connus.has(s.toLowerCase())).map(nom => ({ nom, maitrise: 0 }))]
      });
    }
  }
  return () => retour.reverse().forEach(f => f());
}

const prochaineTeinte = () => { const p = new Set(matieres().map(m => m.teinte)); const i = TEINTES.findIndex((_, k) => !p.has(k)); return i < 0 ? 7 : i; };

/* ---------- Répétition espacée (boîtes de Leitner) ---------- */
const INTERVALLES = [1, 1, 3, 7, 14, 30];
/* Date de la prochaine révision, au plus tard la veille de l'examen. */
function echeance(matiere, jours) {
  const due = plus(auj(), jours), ex = S.matieres.get(matiere)?.examDate;
  return ex && ex > plus(auj(), 1) && due >= ex ? plus(ex, -1) : due;
}
function noterCarte(id, note) {
  const c = S.cartes.get(id); if (!c) return;
  const boite = note === 'acquis' ? Math.min(5, (c.boite || 0) + 1) : note === 'difficile' ? c.boite || 0 : 0;
  magasin.modifier('cartes', id, { boite, due: echeance(c.matiere, note === 'acquis' ? INTERVALLES[boite] : 1), vues: (c.vues || 0) + 1, ratees: (c.ratees || 0) + (note === 'revoir' ? 1 : 0) });
}

/* ---------- Export Calendrier (.ics), avec rappel 15 minutes avant ---------- */
function versICS() {
  const e = t => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
  const plier = l => { const o = []; let b = ''; for (const ch of l) { if (new TextEncoder().encode(b + ch).length > 73) { o.push(b); b = ' '; } b += ch; } return [...o, b].join('\r\n'); };
  const t = (d, m) => { const j = plus(d, Math.floor(m / 1440)); return j.replace(/-/g, '') + 'T' + enHeure(m % 1440).replace(':', '') + '00'; };
  const tampon = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pibble study//Planning//FR'];
  /* « @etude » est l'ancien nom de l'application. Il reste dans l'identifiant pour que Calendrier reconnaisse les séances déjà importées. */
  const ev = (id, titre, d, m, dur, desc, lieu, alarme) => L.push('BEGIN:VEVENT', `UID:${id}@etude`, `DTSTAMP:${tampon}`, ...(m == null ? [`DTSTART;VALUE=DATE:${d.replace(/-/g, '')}`] : [`DTSTART:${t(d, m)}`, `DTEND:${t(d, m + dur)}`]),
    `SUMMARY:${e(titre)}`, ...(desc ? [`DESCRIPTION:${e(desc)}`] : []), ...(lieu ? [`LOCATION:${e(lieu)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(titre)}`, `TRIGGER:-${alarme}`, 'END:VALARM', 'END:VEVENT');
  for (const s of seances()) if (etatDe(s) === 'prevue') ev(s.id, `Étude : ${nomMatiere(s.matiere)}`, s.date, enMin(s.debut), s.duree, s.objectif, '', 'PT15M');
  for (const m of examens()) ev('ex-' + m.id, `Examen : ${m.nom}`, m.examDate, heureValide(m.examHeure) ? enMin(m.examHeure) : null, 180, '', m.lieu, 'P1D');
  return [...L, 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
}

'use strict';
/* Dialogues : chaque entrée décrit un formulaire et ce qu'il enregistre. */

const ch = (label, html, aide) => `<label class="ch">${label}${html}${aide ? `<small>${aide}</small>` : ''}</label>`;
const optMatieres = (sel, vide) => (vide ? `<option value="">${vide}</option>` : '') + matieres().map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.nom)}</option>`).join('');
const options = (l, sel) => l.map(([v, t]) => `<option value="${v}" ${String(v) === String(sel) ? 'selected' : ''}>${t}</option>`).join('');
const listeSujets = (id, m) => `<datalist id="${id}">${(S.matieres.get(m)?.sujets || []).map(s => `<option value="${esc(s.nom)}">`).join('')}</datalist>`;

const D = {
  matiere: {
    titre: a => a.id ? 'Modifier la matière' : 'Nouvelle matière',
    corps: a => { const m = S.matieres.get(a.id) || {}; return `
      ${ch('Matière', `<input id="m-nom" name="nom" required maxlength="80" value="${esc(m.nom || '')}" placeholder="Biologie cellulaire">`)}
      <div class="rang3">${ch("Date de l'examen", `<input id="m-date" name="examDate" type="date" value="${m.examDate || ''}">`)}${ch('Heure', `<input id="m-heure" name="examHeure" type="time" value="${m.examHeure || ''}">`)}${ch('Lieu', `<input id="m-lieu" name="lieu" maxlength="80" value="${esc(m.lieu || '')}">`)}</div>
      ${ch('Sujets à maîtriser', `<textarea id="m-sujets" name="sujets" rows="6" placeholder="Un sujet par ligne">${esc((m.sujets || []).map(s => s.nom).join('\n'))}</textarea>`, 'Un sujet par ligne. Le planning les répartit et suit ta maîtrise de chacun.')}
      <div class="rang2">${ch('Difficulté pour toi', `<select id="m-diff" name="difficulte">${options([[1, 'Très facile'], [2, 'Facile'], [3, 'Moyenne'], [4, 'Difficile'], [5, 'Très difficile']], m.difficulte || 3)}</select>`)}${ch('Heures visées', `<input id="m-obj" name="objectifH" type="number" inputmode="numeric" min="0" max="300" value="${m.objectifH ?? 15}">`)}</div>`; },
    suppr: 'matieres',
    envoi(v, a) {
      const m = S.matieres.get(a.id) || { maitrise: 0, teinte: prochaineTeinte() }, connus = Object.fromEntries((m.sujets || []).map(s => [s.nom.toLowerCase(), s]));
      const noms = [...new Set(v.sujets.split('\n').map(s => s.replace(/^\s*[-•*]\s*/, '').trim().slice(0, 120)).filter(Boolean))];
      return magasin.ecrire('matieres', a.id || nouvelId(), { ...m, nom: v.nom.trim(), examDate: v.examDate, examHeure: v.examHeure, lieu: v.lieu.trim(), difficulte: +v.difficulte, objectifH: +v.objectifH || 0, sujets: noms.map(nom => ({ nom, maitrise: connus[nom.toLowerCase()]?.maitrise || 0 })) });
    }
  },
  seance: {
    titre: a => a.id ? 'Modifier la séance' : 'Nouvelle séance',
    corps: a => { const s = S.seances.get(a.id) || { date: a.date || auj(), debut: a.debut || prochaineHeure(a.date || auj()), duree: dispos().duree, matiere: S.matieres.has(a.matiere) ? a.matiere : matieres()[0]?.id, sujet: a.sujet || '' }; return `
      ${matieres().length ? ch('Matière', `<select id="s-mat" name="matiere" data-c="majSujets">${optMatieres(s.matiere)}</select>`) : '<p class="note">Ajoute d’abord une matière pour y rattacher ta séance.</p>'}
      ${ch('Sujet', `<input id="s-sujet" name="sujet" list="s-liste" maxlength="120" value="${esc(s.sujet || '')}" autocomplete="off">`)}<div id="s-sujets">${listeSujets('s-liste', s.matiere)}</div>
      ${ch('Objectif', `<input id="s-obj" name="objectif" maxlength="240" value="${esc(s.objectif || '')}" placeholder="Refaire les exercices 4 à 9">`)}
      <div class="rang3">${ch('Date', `<input id="s-date" name="date" type="date" required value="${s.date}">`)}${ch('Début', `<input id="s-debut" name="debut" type="time" required step="300" value="${s.debut}">`)}${ch('Durée', `<select id="s-duree" name="duree">${options([...new Set([25, 30, 45, 50, 60, 75, 90, 120, 150, 180, s.duree])].sort((x, y) => x - y).map(x => [x, fDuree(x)]), s.duree)}</select>`)}</div>
      ${s.bilan ? `<div class="rep"><strong>Bilan : ${MAITRISE[s.bilan.maitrise] || ''}, ${fDuree(s.minutes || 0)}</strong>${s.bilan.difficultes ? `<p>${esc(s.bilan.difficultes)}</p>` : ''}</div>` : ''}${s.notes ? `<details><summary>Notes de séance</summary><p class="pre">${esc(s.notes)}</p></details>` : ''}`; },
    plus: a => a.id ? bouton('demarrer', S.seances.get(a.id)?.etat === 'faite' ? 'Rouvrir' : 'Commencer', { i: 'lire', d: { id: a.id } }) : '',
    suppr: 'seances',
    envoi(v, a) {
      if (!S.matieres.has(v.matiere)) { toast('Ajoute d’abord une matière.'); return false; }
      const avant = a.id ? S.seances.get(a.id) : null;
      const s = avant || { etat: 'prevue', etapes: [], notes: '' }, n = { ...s, matiere: v.matiere, sujet: v.sujet.trim(), objectif: v.objectif.trim(), date: v.date, debut: v.debut, duree: +v.duree }, c = chevauche({ ...n, id: a.id });
      const ok = magasin.ecrire('seances', a.id || nouvelId(), n);
      if (ok && c) toast(`Attention : cette séance chevauche ${nomMatiere(c.matiere)} à ${c.debut}.`, avant ? 'Annuler' : null, avant ? () => magasin.ecrire('seances', a.id, avant) : null);
      else if (ok && avant && (avant.date !== n.date || avant.debut !== n.debut || avant.duree !== n.duree || avant.objectif !== n.objectif || avant.matiere !== n.matiere))
        toast('Séance mise à jour.', 'Annuler', () => magasin.ecrire('seances', a.id, avant));
      return ok;
    }
  },
  dispos: {
    titre: () => 'Tes disponibilités', large: true,
    corps: () => { const d = dispos(); return `<div class="semaine"><p class="note">Laisse vide un jour où tu n'étudies pas.</p>${[1, 2, 3, 4, 5, 6, 0].map(j => { const p = d.jours[j] || []; return `<div><b>${JOURS[j]}</b>${[0, 1].map(k => `<span><input id="d-${j}-${k}-a" type="time" name="${j}-${k}-a" step="900" value="${p[k]?.[0] || ''}" aria-label="${JOURS[j]}, plage ${k + 1}, début"> à <input id="d-${j}-${k}-b" type="time" name="${j}-${k}-b" step="900" value="${p[k]?.[1] || ''}" aria-label="${JOURS[j]}, plage ${k + 1}, fin"></span>`).join('')}</div>`; }).join('')}</div>
      <div class="rang3">${ch("Durée d'une séance", `<select id="d-duree" name="duree">${options([25, 45, 50, 60, 75, 90, 120].map(x => [x, fDuree(x)]), d.duree)}</select>`)}${ch('Pause entre deux', `<select id="d-pause" name="pause">${options([0, 5, 10, 15, 20, 30].map(x => [x, x ? x + ' min' : 'Aucune']), d.pause)}</select>`)}${ch('Maximum par jour', `<select id="d-max" name="maxJour">${options([60, 120, 180, 240, 300, 360, 480, 600].map(x => [x, fDuree(x)]), d.maxJour)}</select>`)}</div>`; },
    envoi(v) {
      const jours = {};
      for (let j = 0; j < 7; j++) {
        jours[j] = [0, 1].map(k => [v[`${j}-${k}-a`], v[`${j}-${k}-b`]]).filter(([a, b]) => a && b).sort((a, b) => a[0].localeCompare(b[0]));
        if (jours[j].some(([a, b]) => enMin(b) <= enMin(a))) { toast(`${JOURS[j]} : la fin doit venir après le début.`); return false; }
        if (jours[j][1] && enMin(jours[j][1][0]) < enMin(jours[j][0][1])) jours[j] = [[jours[j][0][0], [jours[j][0][1], jours[j][1][1]].sort().at(-1)]];
      }
      return magasin.ecrire('reglages', 'dispos', { jours, duree: +v.duree, pause: +v.pause, maxJour: +v.maxJour });
    }
  },
  planifier: {
    titre: () => 'Préparer mon planning',
    corps: () => { const ex = examens(), v = aVenirPrevues().length, s = slotsPlan(), r = v ? slotsPlan(true) : s; return ex.length ? `<p>${pluriel(ex.length, 'examen', 'examens')} jusqu'au ${esc(fDate(ex.at(-1).examDate))}. ${s.length ? `Il te reste <b>${pluriel(s.length, 'créneau libre', 'créneaux libres')}</b> de ${fDuree(dispos().duree)}.` : v ? 'Tous tes créneaux sont déjà planifiés.' : "Aucune plage libre avant tes examens : ajoute-en dans tes disponibilités."}</p>
      ${v ? `<label class="bascule"><input type="checkbox" name="refaire" ${s.length ? '' : 'checked'}><span>Repartir de zéro : remplacer ${v > 1 ? `les ${v} séances` : 'la séance'} à venir (${pluriel(r.length, 'créneau', 'créneaux')})</span></label>` : ''}
      ${Math.max(s.length, r.length) === MAX_SLOTS ? `<p class="note">La proposition couvrira les ${MAX_SLOTS} premiers créneaux. Relance-la ensuite pour compléter.</p>` : ''}
      ${ch('Une consigne pour ton agent ?', '<textarea id="p-note" name="note" rows="3" placeholder="Commence par la chimie, garde le dimanche léger"></textarea>' + boutonMicro('p-note', 'Dicter'), 'Facultatif.')}<p class="note">Rien ne change avant que tu valides.</p>`
      : `<p>Ajoute au moins une matière avec une date d'examen à venir. Le planning se construit à rebours à partir de cette date.</p>`; },
    valider: () => !examens().length ? 'Ajouter une matière' : slotsPlan(true).length ? "Demander à l'agent" : 'Régler mes disponibilités',
    plus: () => slotsPlan(true).length ? bouton('planLocal', "Répartir sans l'agent") : '',
    envoi(v) {
      if (!examens().length) { ouvrir('matiere', {}); return 'garder'; }
      const slots = slotsPlan('refaire' in v); if (!slots.length) { ouvrir('dispos', {}); return 'garder'; }
      patienter('Ton agent prépare ton planning', async signal => {
        const a = await planAgent(slots, v.note.trim(), signal);
        if (!a.length) throw { code: 'invalid_json' };
        ouvrir('proposition', { actions: [...vidage('refaire' in v), ...a] });
      });
      return 'garder';
    }
  },
  proposition: {
    titre: a => a.titre || 'Proposition à valider', large: true,
    corps: a => { let dj = null; return `<p>${resumeActions(a.actions)}. Décoche ce que tu ne veux pas.${a.note ? ' ' + esc(a.note) : ''}</p><div class="actions">${a.actions.map((x, i) => {
      const s = x.id ? S.seances.get(x.id) : null, d = x.op === 'supprimer' ? s?.date : x.date, t = x.op !== 'matiere' && d && d !== dj ? `<h3>${esc(fDate(d))}</h3>` : ''; if (d) dj = d;
      if (x.op === 'vider') return `<label class="act"><input type="checkbox" name="a${i}" checked><span><strong>Retirer ${x.ids.length > 1 ? `les ${x.ids.length} séances` : 'la séance'} à venir actuelle${x.ids.length > 1 ? 's' : ''}</strong><em>Tes séances terminées et leurs notes sont conservées.</em></span></label>`;
      const choc = x.op !== 'supprimer' && x.op !== 'matiere' && chevauche(x, a.actions.flatMap(y => y.ids || (y.id ? [y.id] : [])));
      const m = S.matieres.get(x.matiere || s?.matiere);
      return `${t}<label class="act"><input type="checkbox" name="a${i}" checked>${x.op === 'matiere' ? `<span><strong>${esc(x.nom)}</strong><em>${x.examDate ? `Examen le ${esc(fDate(x.examDate))}${x.examHeure ? ' à ' + x.examHeure : ''}` : 'Date non trouvée dans tes documents'}${x.sujets.length ? `. Sujets : ${esc(x.sujets.join(', '))}` : ''}</em></span>`
        : `<time>${x.op === 'supprimer' ? s?.debut || '' : x.debut}</time><span><strong>${pastille(m)}${esc(m?.nom || 'Séance')}${x.op === 'supprimer' ? ' : à supprimer' : x.op === 'deplacer' ? ` : déplacée du ${esc(fCourt(s?.date || x.date))}, ${s?.debut || ''}` : ''}</strong><em>${esc(x.objectif || s?.objectif || '')}</em>${choc ? `<em class="alerte">Chevauche ${esc(nomMatiere(choc.matiere))} à ${choc.debut}</em>` : ''}</span><small>${fDuree(x.duree || s?.duree || 0)}</small>`}</label>`; }).join('')}</div>`; },
    valider: () => 'Appliquer',
    envoi(v, a) {
      const choisies = a.actions.filter((_, i) => v['a' + i]);
      if (!choisies.length) { toast('Coche au moins un élément, ou ferme la proposition.'); return false; }
      if (!magasin.peutEcrire()) return false;
      const annuler = appliquer(choisies);
      if (a.f) { const t = tours(a.f); ecrireTours(a.f, t.map((m, i) => i === +a.i ? { ...m, etat: 'appliquee' } : m)); }
      const premiere = choisies.filter(x => x.date).map(x => x.date).sort()[0];
      if (premiere) { ui.semaine = premiere; aller('planning'); } else if (choisies.some(x => x.op === 'matiere')) aller('matieres');
      toast(`C'est fait : ${resumeActions(choisies, true)}.`, 'Annuler', annuler);
      return true;
    }
  },
  doc: {
    titre: () => 'Document',
    corps: a => { const d = S.documents.get(a.id) || {}; magasin.lireTexte(a.id).then(t => { const z = $('#apercu-doc'); if (z) z.textContent = t.slice(0, 6000) + (t.length > 6000 ? '\n…' : ''); }).catch(() => {}); return `${ch('Titre', `<input id="o-titre" name="titre" required maxlength="120" value="${esc(d.titre || '')}">`)}
      <div class="rang2">${ch('Genre', `<select id="o-type" name="type">${options(Object.entries(TYPES_DOC).filter(([k]) => k !== 'consignes'), d.type)}</select>`)}${ch('Matière', `<select id="o-mat" name="matiere">${optMatieres(d.matiere, 'Toutes')}</select>`)}</div><p class="pre apercu" id="apercu-doc">Ouverture du texte…</p>`; },
    suppr: 'documents',
    envoi: (v, a) => magasin.modifier('documents', a.id, { titre: v.titre.trim(), type: v.type, matiere: v.matiere })
  },
  import: {
    titre: () => 'Importer ton agent et tes cours', large: true,
    corps: () => `<label class="depot" id="depot"><input type="file" multiple data-c="fichiers">${ico('importer')}<strong>Choisir des fichiers</strong><span>PDF, Word, texte, ou photos de tes notes. Tu peux aussi les glisser ici.</span></label>
      <div id="fichiers">${lignesImport()}</div>
      ${ch('Ou colle les consignes de ton agent', `<textarea id="i-texte" name="texte" rows="5" placeholder="Tu es mon tuteur…"></textarea>`)}
      ${agent().consignes ? `<label class="bascule"><input type="checkbox" name="remplacer" checked><span>Remplacer les consignes actuelles</span></label>` : ''}`,
    valider: () => 'Importer',
    envoi(v) {
      const prets = imports.filter(f => f.texte), consignes = [...prets.filter(f => f.type === 'consignes').map(f => f.texte), v.texte.trim()].filter(Boolean).join('\n\n');
      if (imports.some(f => f.etat === 'lecture')) { toast('Lecture des fichiers en cours.'); return false; }
      if (!prets.length && !consignes) { toast('Choisis un fichier ou colle des consignes.'); return false; }
      if (!magasin.peutEcrire()) return false;
      const garde = agent().consignes && !v.remplacer ? agent().consignes + '\n\n' : '';
      if (consignes) magasin.ecrire('reglages', 'agent', { ...agent(), consignes: (garde + consignes).slice(0, 60000) });
      const docs = prets.filter(f => f.type !== 'consignes');
      patienter('Enregistrement de tes cours', async () => {
        for (const f of docs) { const id = nouvelId(), parts = await magasin.ecrireTexte(id, f.texte); magasin.ecrire('documents', id, { titre: (f.photo ? f.nom : f.nom.replace(/\.[^.]+$/, '')).slice(0, 120), type: f.type, matiere: f.matiere || '', parts, taille: f.texte.length, actif: true, cree: Date.now() }); }
        imports = []; ui.agentOnglet = docs.length ? 'cours' : 'perso';
        if (docs.length) ouvrir('importe', { n: docs.length, c: !!consignes }); else { fermer(); aller('agent'); toast('Consignes importées.'); }
      });
      return 'garder';
    }
  },
  importe: {
    titre: () => 'Import terminé',
    corps: a => `<p>${a.c ? 'Les consignes et ' : ''}${pluriel(a.n, 'document', 'documents')} sont prêts. Ton agent peut maintenant y chercher tes dates d'examen et les sujets à maîtriser.</p>`,
    valider: () => 'Trouver mes examens', envoi() { A.detecter(); return 'garder'; }
  },
  restaurer: {
    titre: () => 'Restaurer une sauvegarde',
    corps: a => `<p>Fichier <strong>${esc(a.nom)}</strong>${a.date ? ` (export du ${esc(dateValide(a.date) ? fCourt(a.date) : a.date)})` : ''} : <b>${pluriel(a.total, 'élément', 'éléments')}</b> valides${a.textesNb ? ` et ${pluriel(a.textesNb, 'texte de cours', 'textes de cours')}` : ''}.</p>
      <ul class="resume-import">${a.resume.map(x => `<li><span>${esc(x.label)}</span><b>${x.total}${x.remplaces ? ` <small>(${x.remplaces} remplacé${x.remplaces > 1 ? 's' : ''})</small>` : ''}</b></li>`).join('')}</ul>
      <p class="note">${a.remplaces ? `Attention : ${pluriel(a.remplaces, 'élément existant sera remplacé', 'éléments existants seront remplacés')}. Les autres données actuelles restent conservées.` : 'Aucun élément existant ne sera écrasé : les nouvelles données seront ajoutées.'}${a.ignores ? ` ${a.ignores > 1 ? `${a.ignores} éléments abîmés seront ignorés` : 'Un élément abîmé sera ignoré'}.` : ''}</p>`,
    valider: a => a.remplaces ? 'Remplacer et restaurer' : 'Restaurer',
    envoi(v, a) {
      if (!magasin.peutEcrire()) return false;
      patienter('Restauration de ta sauvegarde', async () => {
        for (const [id, t] of Object.entries(a.textes || {})) await magasin.ecrireTexte(id, String(t));
        let n = 0;
        for (const c of COLLECTIONS) for (const [id, obj] of Object.entries(a.donnees[c] || {})) if (magasin.ecrire(c, id, obj)) n++;
        fermer(); aller('jour');
        toast(`${pluriel(n, 'élément restauré', 'éléments restaurés')}.`);
      });
      return 'garder';
    }
  },
  bilan: {
    titre: () => 'Bilan de la séance',
    corps: a => { const s = S.seances.get(a.id), min = mn?.seanceId === a.id ? Math.round(msTravail() / 60000) : s.minutes || 0; return `
      <fieldset class="ch"><legend>${s.sujet ? `Où en es-tu avec « ${esc(s.sujet)} » ?` : `Où en es-tu en ${esc(nomMatiere(s.matiere))} ?`}</legend><div class="seg cinq">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="maitrise" value="${n}" required ${s.bilan?.maitrise === n ? 'checked' : ''}><span>${MAITRISE[n]}</span></label>`).join('')}</div></fieldset>
      ${ch("Qu'est-ce qui bloque encore ?", `<textarea id="b-diff" name="difficultes" rows="3" maxlength="1500">${esc(s.bilan?.difficultes || '')}</textarea>${boutonMicro('b-diff', 'Dicter')}`, 'Ton agent en tiendra compte.')}
      ${ch('Minutes de travail', `<input id="b-min" name="minutes" type="number" inputmode="numeric" min="0" max="600" required value="${min || s.duree}">`)}
      <label class="bascule"><input type="checkbox" name="ajuster"><span>Demander à l'agent d'ajuster la suite</span></label>`; },
    valider: () => 'Enregistrer',
    envoi(v, a) {
      const s = S.seances.get(a.id), note = +v.maitrise, m = S.matieres.get(s.matiere);
      if (!magasin.modifier('seances', a.id, { etat: 'faite', minutes: +v.minutes, bilan: { maitrise: note, difficultes: v.difficultes.trim(), date: Date.now() } })) return false;
      if (m) { const i = (m.sujets || []).findIndex(x => x.nom === s.sujet); magasin.modifier('matieres', m.id, i >= 0 ? { sujets: m.sujets.map((x, k) => k === i ? { ...x, maitrise: note } : x) } : { maitrise: note }); }
      if (mn?.seanceId === a.id) { mn = null; garderMn(); verrou?.release?.().catch(() => {}); }
      ui.seance = null; quiz = null; rendreSeance(); aller(v.ajuster ? 'agent' : 'jour');
      if (v.ajuster) { ui.agentOnglet = 'discussion'; rendre(); envoyer('principal', `Je viens de terminer une séance de ${nomMatiere(s.matiere)}${s.sujet ? ` sur « ${s.sujet} »` : ''} (${v.minutes} min). Maîtrise : ${MAITRISE[note].toLowerCase()}. ${v.difficultes.trim() ? `Ce qui bloque : ${v.difficultes.trim()}. ` : ''}Ajuste la suite de mon planning si c'est utile.`); }
      else { toast(`Séance enregistrée : ${fDuree(+v.minutes)} de travail.${prime(Math.round(+v.minutes))}`, '', null, pibble('feter', 'fete')); pluieFeuilles(); }
      return true;
    }
  }
};
const MAX_SLOTS = 90;
const aVenirPrevues = () => seances().filter(s => s.date >= auj() && etatDe(s) === 'prevue' && mn?.seanceId !== s.id);
const slotsPlan = refaire => { const ex = examens(), v = refaire ? new Set(aVenirPrevues().map(s => s.id)) : null; return ex.length ? creneaux(auj(), plus(ex.at(-1).examDate, -1), v ? seances().filter(s => !v.has(s.id)) : seances()).slice(0, MAX_SLOTS) : []; };
const vidage = oui => oui && aVenirPrevues().length ? [{ op: 'vider', ids: aVenirPrevues().map(s => s.id) }] : [];
const prochaineHeure = d => { const [c] = creneaux(d, d); return c?.debut || (d === auj() ? enHeure(Math.min(1380, Math.ceil(maintenantMin() / 30) * 30)) : '18:00'); };

let imports = [];
const lignesImport = () => imports.map((f, i) => `<div class="fichier ${f.etat}"><div><strong>${esc(f.nom)}</strong><small>${f.etat === 'lecture' ? f.attente || 'Lecture…' : f.etat === 'erreur' ? esc(f.erreur) : `${pluriel(Math.max(1, Math.round(f.texte.length / 1800)), 'page', 'pages')} de texte`}</small></div>
  ${f.etat === 'ok' ? `<select data-c="importType" data-i="${i}" aria-label="Genre de ${esc(f.nom)}">${options(Object.entries(TYPES_DOC), f.type)}</select>${f.type !== 'consignes' && matieres().length ? `<select data-c="importMat" data-i="${i}" aria-label="Matière de ${esc(f.nom)}">${optMatieres(f.matiere, 'Toutes les matières')}</select>` : ''}` : ''}
  ${bouton('retirerFichier', '', { i: 'fermer', label: `Retirer ${f.nom}`, d: { i } })}</div>`).join('');
const peindreImports = () => { const z = $('#fichiers'); if (z) z.innerHTML = lignesImport(); };
const matiereDuNom = nom => matieres().find(m => nom.toLowerCase().includes(m.nom.toLowerCase().split(' ')[0]))?.id || '';
async function ajouterFichiers(liste) {
  const l = [...liste].slice(0, 30), photos = l.filter(estImage); if (photos.length) ajouterPhotosCours(photos);
  for (const f of l.filter(x => !estImage(x))) {
    const e = { nom: f.name, etat: 'lecture', type: 'cours', matiere: matiereDuNom(f.name) };
    imports.push(e); peindreImports();
    try { e.texte = await lireFichier(f); e.type = devinerType(f.name, e.texte); e.etat = 'ok'; }
    catch (x) { e.etat = 'erreur'; e.erreur = x?.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe.' : x?.message || 'Fichier illisible.'; }
    peindreImports();
  }
}

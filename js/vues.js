'use strict';
/* Vues : chaque fonction rend le HTML d'un écran à partir des données. */

const TRACES = {
  jour: '<path d="M4 19h16M7 19v-6M12 19V6M17 19v-9"/>', planning: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.500 3.500v4"/>',
  matieres: '<path d="M12 6.500C10 5 7 4.700 4 5v13.500c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V5c-3-.3-6 0-8 1.500zM12 6.500V20"/>', cartes: '<rect x="3.500" y="8" width="13" height="12" rx="2.500"/><path d="M8 4.500h9.500a3 3 0 0 1 3 3V16"/>',
  lecons: '<path d="M12 5L2.500 9.500 12 14l9.500-4.500z"/><path d="M6.500 11.700v4.300c1.500 1.500 3.500 2.300 5.500 2.300s4-.8 5.500-2.300v-4.300M21.500 9.500v5"/>', drapeau: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>',
  agent: '<path d="M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H11l-4.500 4v-4A2.500 2.500 0 0 1 4 13.500z"/><path d="M8.500 10h7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', gauche: '<path d="M14.500 6l-6 6 6 6"/>', droite: '<path d="M9.500 6l6 6-6 6"/>', fermer: '<path d="M6 6l12 12M18 6L6 18"/>', importer: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  lire: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 6v12M15.500 6v12" stroke-width="3"/>', coche: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', suppr: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>',
  envoi: '<path d="M12 19V5M6 11l6-6 6 6"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor"/>', refaire: '<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500V8.500h4"/>', panneau: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M14 5v14"/>', crayon: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', son: '<path d="M5 10v4h3l4 3.500v-11L8 10zM15.500 9.500a4 4 0 0 1 0 5M18 7a7.500 7.500 0 0 1 0 10"/>', muet: '<path d="M5 10v4h3l4 3.500v-11L8 10zM16 10l4 4M20 10l-4 4"/>',
  monte: '<path d="M7 17L17 7M9 7h8v8"/>', descend: '<path d="M7 7l10 10M17 9v8H9"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  nuage: '<path d="M7.500 18.500a4 4 0 0 1-.6-7.950 5.500 5.500 0 0 1 10.600-.9A4.450 4.450 0 0 1 17 18.500z"/>',
  photo: '<path d="M4 9a2.500 2.500 0 0 1 2.500-2.500H8L9.500 4.500h5L16 6.500h1.500A2.500 2.500 0 0 1 20 9v7.500a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500z"/><circle cx="12" cy="12.500" r="3.300"/>', qcm: '<path d="M3.500 7l1.800 1.800L8.500 5.500M3.500 16l1.800 1.800 3.200-3.300M12 7.500h8.500M12 16.500h8.500"/>',
  micro: '<rect x="9" y="3" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', coeur: '<path d="M12 19.500C5 15 3.500 11.500 4 8.800 4.700 5.200 9.500 4.500 12 8.300c2.500-3.800 7.300-3.100 8 .5.500 2.700-1 6.200-8 10.700z"/>',
  balle: '<circle cx="12" cy="12" r="8.500"/><path d="M5.500 6.500c3.500 3 3.500 8 0 11M18.500 6.500c-3.500 3-3.500 8 0 11"/>',
  sousou: '<circle cx="12" cy="12" r="9.500" fill="#f3bd58" stroke="#9a6420"/><g fill="#8a5212" stroke="none"><path d="M12 11.500c2.300 0 4.200 2 4.200 3.700 0 2-2.300 1.600-4.200 1.600s-4.200.4-4.200-1.600c0-1.700 1.900-3.700 4.200-3.700z"/><circle cx="7.300" cy="10.800" r="1.450"/><circle cx="10.300" cy="8.300" r="1.550"/><circle cx="13.700" cy="8.300" r="1.550"/><circle cx="16.700" cy="10.800" r="1.450"/></g>',
  lune: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRACES[n]}</svg>`;
const pastille = m => `<i class="pt" style="--t:${teinte(m)}"></i>`;
const bouton = (a, texte, o = {}) => `<button type="button" class="b ${o.c || ''}" data-a="${a}" ${Object.entries(o.d || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${o.label ? `aria-label="${esc(o.label)}"` : ''} ${o.k ? `aria-keyshortcuts="${esc(o.k)}" title="${esc(o.title || o.label || texte)}"` : o.title ? `title="${esc(o.title)}"` : ''} ${o.pressed != null ? `aria-pressed="${!!o.pressed}"` : ''} ${o.id ? `id="${esc(o.id)}"` : ''} ${o.off ? 'disabled' : ''}>${o.i ? ico(o.i) : ''}${texte ? `<span>${texte}</span>` : ''}</button>`;
function texteSauvegarde() {
  if (magasin.mode === 'demo') return 'Exemple (non enregistré)';
  const { etat, heure } = magasin.sauvegarde || {};
  if (etat === 'en_cours') return 'Enregistrement…';
  if (etat === 'erreur') return 'Erreur de sauvegarde';
  if (etat === 'ok' && heure) return `Enregistré à ${heure}`;
  return '';
}
const etatSaveHtml = () => { const { etat } = magasin.sauvegarde || {}; return `<span class="etat-save ${esc(etat || 'pret')}" data-save aria-live="polite">${esc(texteSauvegarde())}</span>`; };

/* ---------- Aujourd'hui ---------- */
function ligneSession() {
  const ex = examens(), t0 = auj(), dernier = ex.at(-1)?.examDate || plus(t0, 13);
  const n = borne(ecart(t0, dernier) + 1, 14, 42), js = Array.from({ length: n }, (_, i) => plus(t0, i));
  const tot = js.map(j => { const s = seances().filter(x => x.date === j); return { p: s.reduce((a, x) => a + x.duree, 0), f: s.filter(x => x.etat === 'faite').reduce((a, x) => a + x.duree, 0) }; });
  const max = Math.max(120, ...tot.map(t => t.p)), fins = [];
  const etiquettes = ex.filter(m => ecart(t0, m.examDate) < n).map(m => {
    const i = ecart(t0, m.examDate), x = (i + .5) / n * 100, l = 5 + m.nom.length * 1.15, droite = x + l > 95, deb = droite ? x - l : x, fin = droite ? x : x + l;
    let k = fins.findIndex(f => f < deb); if (k < 0) k = fins.length; fins[k] = fin;
    return { m, x, k, droite };
  });
  const h = Math.max(1, fins.length) * 30;
  return `<div class="ligne defile" data-defile="ligne" tabindex="0" role="group" aria-label="Séances prévues jusqu'au dernier examen">
    <div class="ligne-in" style="--n:${n};--h:${h}px">
      ${etiquettes.map(e => `<div class="drapeau ${e.droite ? 'dr' : ''}" style="left:${e.x}%;--k:${e.k}"><span>${pastille(e.m)}${esc(e.m.nom)}</span></div>`).join('')}
      <div class="jours">${js.map((j, i) => `<button type="button" class="jl ${i === 0 ? 'ici' : ''}" data-a="voirSemaine" data-d="${j}" data-tip="${esc(fCourt(j))} : ${tot[i].p ? fDuree(tot[i].p) + ' prévues' : 'rien de prévu'}" aria-label="${esc(fDate(j))}, ${tot[i].p ? fDuree(tot[i].p) + ' prévues' : 'rien de prévu'}">
        <span class="col"><b style="height:${tot[i].p / max * 100}%"><u style="height:${tot[i].p ? tot[i].f / tot[i].p * 100 : 0}%"></u></b></span>
        <small>${jour(j).getDate()}</small></button>`).join('')}</div>
    </div></div>`;
}

const carteSeance = (s, date) => {
  const m = S.matieres.get(s.matiere), e = etatDe(s);
  if (ui.editionSeance === s.id && e !== 'faite') {
    const durs = [...new Set([25, 30, 45, 50, 60, 75, 90, 120, s.duree])].sort((a, b) => a - b);
    return `<article class="seance ${e} en-edition"><time>${date ? `<small>${esc(fCourt(s.date))}</small>` : ''}${s.debut}<small>${fDuree(s.duree)}</small></time>
      <form class="seance-edit" data-id="${s.id}">
        <input id="edit-obj-${s.id}" name="objectif" value="${esc(s.objectif || s.sujet || '')}" maxlength="240" placeholder="Objectif de la séance" aria-label="Objectif">
        <select name="duree" aria-label="Durée">${durs.map(x => `<option value="${x}" ${x === s.duree ? 'selected' : ''}>${fDuree(x)}</option>`).join('')}</select>
        <div class="seance-edit-btns"><button type="submit" class="b plein rond" aria-label="Enregistrer">${ico('coche')}</button>${bouton('annulerEdition', '', { i: 'fermer', c: 'rond', label: 'Annuler la modification' })}</div>
      </form></article>`;
  }
  return `<article class="seance ${e}"><time>${date ? `<small>${esc(fCourt(s.date))}</small>` : ''}${s.debut}<small>${fDuree(s.duree)}</small></time>
    <button type="button" class="corps" data-a="ouvrir" data-n="seance" data-id="${s.id}"><strong>${pastille(m)}${esc(nomMatiere(s.matiere))}</strong><span>${esc(s.objectif || s.sujet || 'Séance libre')}</span><span class="sr-only">, modifier la séance</span></button>
    ${e === 'faite' ? `<span class="etiq">${ico('coche')}Faite</span>` : `<div class="seance-actions">${bouton('editerRapide', '', { i: 'crayon', c: 'rond subtile', label: `Modifier rapidement ${nomMatiere(s.matiere)}`, d: { id: s.id } })}${s.date <= auj() && reportable(s) ? bouton('reporterDemain', 'Demain', { c: 'subtile', label: `Reporter ${nomMatiere(s.matiere)} à demain`, d: { id: s.id } }) : ''}${bouton('demarrer', mn?.seanceId === s.id ? 'Reprendre' : 'Commencer', { c: date || s.date > auj() ? '' : 'plein', i: 'lire', d: { id: s.id } })}</div>`}</article>`;
};
function formAjoutRapide() {
  const ms = matieres(); if (!ms.length) return '';
  const matSel = ui.matiereRapide && S.matieres.has(ui.matiereRapide) ? ui.matiereRapide : ms[0].id;
  const durSel = +ui.dureeRapide || dispos().duree || 60;
  const durs = [...new Set([25, 30, 45, 50, 60, 75, 90, 120, durSel])].sort((a, b) => a - b);
  return `<form class="ajout-rapide" autocomplete="off">
    <input id="ajout-rapide-obj" name="objectif" maxlength="240" placeholder="Nouvelle séance pour aujourd'hui… (Entrée)" aria-label="Objectif de la séance rapide" aria-keyshortcuts="N">
    <select id="ajout-rapide-mat" name="matiere" aria-label="Matière">${ms.map(m => `<option value="${m.id}" ${m.id === matSel ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select>
    <select id="ajout-rapide-duree" name="duree" aria-label="Durée">${durs.map(x => `<option value="${x}" ${x === durSel ? 'selected' : ''}>${fDuree(x)}</option>`).join('')}</select>
    <button type="submit" class="b plein rond" aria-label="Ajouter la séance" title="Ajouter la séance">${ico('plus')}</button>
  </form>`;
}

function etapesDepart() {
  const a = !!agent().consignes || S.documents.size > 0, e = examens().length > 0, d = S.reglages.has('dispos');
  return [
    [a, 'Importe ton agent', 'Colle ses consignes et ajoute tes cours : PDF, Word ou texte.', 'ouvrir', { n: 'import' }, 'Importer'],
    [e, 'Ajoute tes examens', 'Une matière, une date et les sujets à maîtriser.', 'ouvrir', { n: 'matiere' }, 'Ajouter'],
    [d, 'Indique tes disponibilités', "Les plages où tu peux étudier et la durée d'une séance.", 'ouvrir', { n: 'dispos' }, 'Régler']
  ];
}
const blocDepart = () => `<div class="depart">${etapesDepart().map(([ok, t, x, a, d, b]) => `<div class="${ok ? 'ok' : ''}"><h3>${ok ? ico('coche') : ''}${t}</h3><p>${x}</p>${bouton(a, ok ? 'Modifier' : b, { c: ok ? '' : 'plein', d })}</div>`).join('')}</div>`;

function vueJour() {
  const ex = examens(), p = ex[0], ds = seances().filter(s => s.date === auj()), incomplet = etapesDepart().some(e => !e[0]);
  if (!S.matieres.size && !S.seances.size) return `<header class="bande accueil">${guirlande('g-bande')}<h1>Prépare ta session d'examens</h1><p>Ton agent te propose un planning adapté à tes examens et à ton temps. Tu valides, puis tu étudies.</p>
    <div class="fantome" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="height:${i === 11 || i === 19 || i === 27 ? 100 : 18 + (i * 37 % 46)}%" class="${i === 11 || i === 19 || i === 27 ? 'x' : ''}"></i>`).join('')}</div></header>
    <section class="page">${blocDepart()}${magasin.mode === 'demo' ? '' : `<p class="exemple">Envie de voir avant de remplir ? ${bouton('demo', 'Explorer avec un exemple', { c: 'lien' })}</p>`}</section>`;
  const reste = p ? ecart(auj(), p.examDate) : null, sem = seances().filter(s => lundi(s.date) === lundi(auj())), pc = parcours();
  const prevu = sem.reduce((t, s) => t + s.duree, 0), fait = minutesFaites(s => lundi(s.date) === lundi(auj()));
  const ratees = seances().filter(s => etatDe(s) === 'manquee' && s.date >= plus(auj(), -14)), dues = cartesDues().length, suivante = seances().find(s => s.date > auj() && etatDe(s) === 'prevue');
  const aVenir = seances().some(s => s.date >= auj() && etatDe(s) === 'prevue');
  return `<header class="bande">${guirlande('g-bande')}<div class="tete"><div><h1>${p ? `${esc(p.nom)}, ${dansJours(reste)}` : 'Aucun examen à venir'}</h1>
      <p>${p ? `Examen le ${esc(fDate(p.examDate))}${p.examHeure ? ` à ${p.examHeure}` : ''}${p.lieu ? `, ${esc(p.lieu)}` : ''}` : 'Ajoute une date d’examen pour bâtir ton planning.'}</p></div>
      <dl><div><dt>Étudié cette semaine</dt><dd>${fDuree(fait)}</dd></div><div><dt>Prévu cette semaine</dt><dd>${fDuree(prevu)}</dd></div>${bouton('semaineBilan', 'Voir ma semaine', { c: 'fantom', d: { l: lundi(auj()) } })}</dl></div>${ligneSession()}</header>
  <section class="page">${incomplet ? blocDepart() : ''}${blocJour()}${blocParcours()}
    <div class="deux"><div><div class="titre"><h2>Aujourd'hui</h2><span>${esc(fDate(auj()))}</span>${bouton('ouvrir', 'Séance', { i: 'plus', d: { n: 'seance', date: auj() }, k: 'N', title: 'Nouvelle séance (N)' })}</div>
      ${formAjoutRapide()}
      ${ds.length ? ds.map(s => carteSeance(s)).join('') : `<div class="vide"><p>${aVenir ? "Rien de prévu aujourd'hui." : 'Ton planning est vide.'}</p>${aVenir ? `${bouton('ouvrir', 'Ajouter une séance', { i: 'plus', d: { n: 'seance', date: auj() } })}${bouton('aller', 'Voir le planning', { d: { v: 'planning' } })}` : bouton('ouvrir', 'Préparer mon planning', { c: 'plein', d: { n: 'planifier' } })}</div>`}
      ${suivante ? `<h3 class="ensuite">Ensuite</h3>${carteSeance(suivante, true)}` : ''}</div>
    <aside>
      ${rappelBilan()}${ratees.length ? `<div class="bloc"><h3>${pluriel(ratees.length, 'séance manquée', 'séances manquées')}</h3><p>Replace-${ratees.length > 1 ? 'les' : 'la'} dans tes prochains créneaux libres.</p>${bouton('replacer', 'Replanifier', { c: 'plein' })}</div>` : ''}
      ${pc.some(e => e.type === 'cartes' && etatEtape(e) === 'a_faire') ? '' : `<div class="bloc"><h3>${dues ? pluriel(dues, 'carte à revoir', 'cartes à revoir') : 'Aucune carte à revoir'}</h3><p>${dues ? 'Quelques minutes suffisent.' : S.cartes.size ? 'Reviens demain.' : 'Ton agent peut en créer depuis tes cours.'}</p>${dues ? bouton('reviser', 'Réviser', { c: 'plein' }) : bouton('ouvrir', 'Créer des cartes', { d: { n: 'generer' } })}</div>`}
      <div class="bloc"><h3>Demander à ${esc(agent().nom)}</h3><div class="pistes">${PISTES.map(q => `<button type="button" data-a="piste" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>
    </aside></div></section>`;
}
const PISTES = ["Que dois-je étudier en priorité aujourd'hui ?", 'Mon planning est-il réaliste ?', 'Fais-moi un QCM sur mon sujet le plus fragile'];

/* ---------- Planning ---------- */
const etroit = () => innerWidth < 760;
function vuePlanning() {
  const l = lundi(ui.semaine), js = Array.from({ length: 7 }, (_, i) => plus(l, i)), ss = seances().filter(s => s.date >= l && s.date <= js[6]);
  const memeMois = jour(l).getMonth() === jour(js[6]).getMonth();
  const tete = `<div class="titre haut"><h1>${jour(l).getDate()}${memeMois ? '' : ' ' + fDate(l, { month: 'long' })} au ${esc(fDate(js[6], { day: 'numeric', month: 'long' }))}</h1>
    <div class="nav">${bouton('semaine', '', { i: 'gauche', label: 'Semaine précédente', d: { n: -7 } })}${bouton('semaine', "Aujourd'hui", { d: { n: 0 } })}${bouton('semaine', '', { i: 'droite', label: 'Semaine suivante', d: { n: 7 } })}</div></div>
    <div class="outils">${bouton('ouvrir', 'Préparer mon planning', { c: 'plein', d: { n: 'planifier' } })}${bouton('ouvrir', 'Séance', { i: 'plus', d: { n: 'seance', date: ui.semaine < auj() && lundi(ui.semaine) === lundi(auj()) ? auj() : ui.semaine }, k: 'N', title: 'Nouvelle séance (N)' })}${bouton('ouvrir', 'Disponibilités', { d: { n: 'dispos' } })}${S.seances.size || examens().length ? bouton('exporterICS', 'Envoyer vers Calendrier') : ''}</div>`;
  if (etroit()) return `<section class="page">${tete}${js.map(j => { const x = ss.filter(s => s.date === j), ex = matieres().filter(m => m.examDate === j); return `<div class="jour-liste ${j === auj() ? 'ici' : ''}"><h3>${esc(fDate(j))}</h3>${ex.map(m => `<p class="examen">${pastille(m)}Examen : ${esc(m.nom)} ${m.examHeure || ''}</p>`).join('')}${x.map(s => carteSeance(s)).join('') || (ex.length ? '' : j >= auj() ? `<button type="button" class="rien-btn" data-a="ouvrir" data-n="seance" data-date="${j}">Libre — ajouter une séance</button>` : '<p class="rien">Libre</p>')}</div>`; }).join('')}</section>`;
  const d = dispos(), bornes = [...Object.values(d.jours).flat().flatMap(([a, b]) => [enMin(a), enMin(b)]), ...ss.flatMap(s => [enMin(s.debut), finDe(s)]), ...matieres().filter(m => js.includes(m.examDate) && m.examHeure).flatMap(m => [enMin(m.examHeure), enMin(m.examHeure) + 120])];
  const h0 = Math.floor(Math.min(9 * 60, ...bornes) / 60), h1 = Math.min(24, Math.ceil(Math.max(20 * 60, ...bornes) / 60)), pct = m => (m - h0 * 60) / ((h1 - h0) * 60) * 100;
  return `<section class="page large">${tete}<div class="defile grille-wrap" data-defile="grille"><div class="grille" style="--nh:${h1 - h0}" data-h0="${h0}" data-h1="${h1}">
    <div class="heures">${Array.from({ length: h1 - h0 }, (_, i) => `<span style="top:${pct((h0 + i) * 60)}%">${h0 + i} h</span>`).join('')}</div>
    ${js.map(j => `<div class="cj ${j === auj() ? 'ici' : ''} ${j < auj() ? 'passe' : ''}"><h3>${esc(fDate(j, { weekday: 'short' }))}<b>${jour(j).getDate()}</b></h3>
      <div class="piste" data-date="${j}" data-a="creerIci">
        ${(d.jours[jour(j).getDay()] || []).map(([a, b]) => `<i class="dispo" style="top:${pct(enMin(a))}%;height:${pct(enMin(b)) - pct(enMin(a))}%"></i>`).join('')}
        ${matieres().filter(m => m.examDate === j).map(m => { const t = enMin(m.examHeure || `${h0}:00`); return `<button type="button" class="blocs ex" data-a="ouvrir" data-n="matiere" data-id="${m.id}" style="top:${pct(t)}%;height:${pct(Math.min(h1 * 60, t + (m.examHeure ? 120 : 60))) - pct(t)}%"><strong>Examen</strong><span>${esc(m.nom)}</span><span>${m.examHeure || ''}</span></button>`; }).join('')}
        ${ss.filter(s => s.date === j).map(s => `<button type="button" class="blocs ${etatDe(s)} ${s.duree < 50 ? 'mini' : ''}" data-glisse="${s.id}" data-a="ouvrir" data-n="seance" data-id="${s.id}" style="--t:${teinte(S.matieres.get(s.matiere))};top:${pct(enMin(s.debut))}%;height:${s.duree / ((h1 - h0) * 60) * 100}%"><strong>${etatDe(s) === 'faite' ? ico('coche') : ''}${esc(nomMatiere(s.matiere))}</strong><span>${esc(s.sujet || s.objectif || '')}</span></button>`).join('')}
        ${j === auj() && maintenantMin() > h0 * 60 && maintenantMin() < h1 * 60 ? `<i class="maintenant" style="top:${pct(maintenantMin())}%"></i>` : ''}
      </div></div>`).join('')}</div></div>
    <p class="note">Touche un espace libre pour ajouter une séance. Garde le doigt sur une séance pour la déplacer.</p></section>`;
}

/* ---------- Matières et progression ---------- */
function vueMatieres() {
  const js = Array.from({ length: 14 }, (_, i) => plus(auj(), i - 13)), v = js.map(j => minutesFaites(s => s.date === j)), max = Math.max(60, ...v), tot = v.reduce((a, b) => a + b, 0);
  const faites = seances().filter(s => s.etat === 'faite').length, ms = matieres();
  return `<section class="page"><div class="titre haut"><h1>Matières</h1>${bouton('ouvrir', 'Matière', { c: 'plein', i: 'plus', d: { n: 'matiere' }, k: 'N', title: 'Nouvelle matière (N)' })}${S.documents.size ? bouton('detecter', 'Trouver mes examens dans mes cours') : ''}</div>
    ${ms.length ? '' : `<div class="vide"><p>Ajoute tes matières avec leur date d'examen, ou laisse ton agent les trouver dans tes plans de cours.</p>${bouton('ouvrir', 'Ajouter une matière', { c: 'plein', i: 'plus', d: { n: 'matiere' } })}${S.documents.size ? bouton('detecter', 'Trouver mes examens') : bouton('ouvrir', 'Importer des cours', { i: 'importer', d: { n: 'import' } })}</div>`}
    ${faites || tot ? `<div class="bilan14"><div><strong>${fDuree(tot)}</strong><span>étudiées en 14 jours${faites ? `, ${pluriel(faites, 'séance terminée', 'séances terminées')} en tout` : ''}</span></div>
      <div class="barres" role="img" aria-label="Temps étudié par jour sur 14 jours, ${fDuree(tot)} au total">${js.map((j, i) => `<div tabindex="0" data-tip="${esc(fCourt(j))} : ${fDuree(v[i])}"><span><b style="height:${v[i] / max * 100}%"></b></span><small>${jour(j).getDate()}</small></div>`).join('')}</div></div>` : ''}
    <div class="matieres">${ms.map(m => {
      const f = minutesFaites(s => s.matiere === m.id) / 60, o = m.objectifH || 0, r = m.examDate ? ecart(auj(), m.examDate) : null, mt = maitriseDe(m);
      return `<article><header><h2>${pastille(m)}${esc(m.nom)}</h2>${bouton('ouvrir', '', { i: 'crayon', label: `Modifier ${m.nom}`, d: { n: 'matiere', id: m.id } })}</header>
        <p class="quand">${m.examDate ? `${esc(fDate(m.examDate))}${m.examHeure ? ', ' + m.examHeure : ''} : <b>${r < 0 ? 'passé' : dansJours(r)}</b>` : "Date d'examen à préciser"}</p>
        <div class="jauge"><div><span>Temps étudié</span><b>${f.toFixed(f % 1 ? 1 : 0).replace('.', ',')} h${o ? ` sur ${o} h` : ''}</b></div>${o ? `<i><u style="width:${Math.min(100, f / o * 100)}%;background:${teinte(m)}"></u></i>` : ''}</div>
        <div class="jauge"><div><span>Maîtrise</span><b>${mt ? MAITRISE[Math.round(mt)] : 'À évaluer'}</b></div></div>
        ${(m.sujets || []).length ? `<ul class="sujets">${m.sujets.map((s, i) => `<li><span>${esc(s.nom)}</span>${bouton('nouvelleLecon', '', { i: 'lecons', c: 'subtile', label: `Leçon sur ${s.nom}`, title: 'Leçon guidée', d: { m: m.id, s: s.nom } })}<div class="crans" role="group" aria-label="Maîtrise de ${esc(s.nom)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-a="noterSujet" data-id="${m.id}" data-i="${i}" data-v="${n}" aria-pressed="${n <= (s.maitrise || 0)}" aria-label="${MAITRISE[n]}" data-tip="${MAITRISE[n]}"><i style="--t:${teinte(m)}"></i></button>`).join('')}</div></li>`).join('')}</ul>` : `<p class="rien">Aucun sujet. Ajoute-les pour un planning plus précis.</p>`}</article>`;
    }).join('')}</div></section>`;
}

/* ---------- Agent ---------- */
function vueAgent() {
  const a = agent(), o = ui.agentOnglet, perso = o === 'cours' ? 'cours' : 'perso', docs = [...S.documents.values()].sort((x, y) => (y.cree || 0) - (x.cree || 0));
  const choix = (nom, v, opts) => `<div class="seg" role="radiogroup" aria-label="${nom}">${opts.map(([k, t]) => `<label><input type="radio" name="${nom}" value="${k}" ${v === k ? 'checked' : ''} data-c="reglerAgent"><span>${t}</span></label>`).join('')}</div>`;
  return `<section class="agent" data-o="${o}">
    <div class="onglets etroit-seul" role="tablist">${[['discussion', 'Discussion'], ['perso', 'Personnaliser'], ['cours', 'Cours']].map(([k, t]) => `<button type="button" role="tab" aria-selected="${o === k}" data-a="ongletAgent" data-o="${k}">${t}</button>`).join('')}</div>
    <div class="col-chat"><div class="titre"><h1>${pibble('visage', 'tete')}${esc(a.nom)}</h1>${tours('principal').length ? bouton('viderFil', 'Nouvelle discussion', { d: { f: 'principal' } }) : ''}</div>${coquilleFil('principal')}</div>
    <div class="col-perso"><div class="onglets large-seul" role="tablist">${[['perso', 'Personnaliser'], ['cours', `Cours${docs.length ? ` (${docs.length})` : ''}`]].map(([k, t]) => `<button type="button" role="tab" aria-selected="${perso === k}" data-a="ongletAgent" data-o="${k}">${t}</button>`).join('')}</div>
      ${perso === 'perso' ? `<form id="f-agent" class="form" onsubmit="return false">
        <label class="ch">Nom<input id="agent-nom" name="nom" value="${esc(a.nom)}" maxlength="40" data-i="reglerAgent"></label>
        <label class="ch">Consignes<textarea id="agent-consignes" name="consignes" rows="11" data-i="reglerAgent" placeholder="Colle ici les instructions de ton agent : son rôle, sa méthode, ce qu'il doit faire ou éviter.">${esc(a.consignes)}</textarea></label>
        ${bouton('ouvrir', 'Importer des fichiers', { i: 'importer', d: { n: 'import' } })}
        <div class="ch"><span>Ton</span>${choix('ton', a.ton, [['bienveillant', 'Bienveillant'], ['direct', 'Direct'], ['exigeant', 'Exigeant']])}</div>
        <div class="ch"><span>Réponses</span>${choix('longueur', a.longueur, [['court', 'Courtes'], ['detaille', 'Détaillées']])}</div>
        <label class="bascule"><input type="checkbox" name="chercher" ${a.chercher ? 'checked' : ''} data-c="reglerAgent"><span>Me faire chercher avant de donner la réponse</span></label>
        <div class="ch compagnon"><span>Compagnon</span><div>${dessinPibble(reglagePibble().actif ? 'tete' : 'dort')}<p><strong>Pibble</strong>${texteReglagePibble()}</p>${reglagePibble().actif ? bouton('ouvrir', 'Voir', { d: { n: 'niche' }, label: 'Voir le coin de Pibble' }) : ''}${bouton('ouvrir', 'Régler', { d: { n: 'pibble' }, label: 'Régler Pibble' })}</div></div>
        <div class="ch"><div class="ligne-save"><span>Modèle</span><strong>${MODELE.nom}</strong></div><p class="note" data-modele aria-live="polite">${esc(texteModele())}</p></div>
        <div class="ch sauvegarde"><div class="ligne-save"><span>Sauvegarde</span>${etatSaveHtml()}</div><p>${{ db: "Tes données sont enregistrées dans ton espace Claude et te suivent d'un appareil à l'autre.", local: 'Tes données restent sur cet appareil.', demo: "Exemple : rien n'est enregistré." }[magasin.mode] || ''}</p><div class="outils">${bouton('sauvegarder', 'Télécharger une copie')}<label class="b fichier-btn"><input type="file" accept=".json,application/json" class="sr-only" data-c="restaurer"><span>Restaurer une copie</span></label></div></div></form>`
      : `<div class="form"><div class="outils">${bouton('ouvrir', 'Importer des cours', { c: 'plein', i: 'importer', d: { n: 'import' } })}${docs.length ? bouton('detecter', 'Trouver mes examens') : ''}</div>
        ${docs.length ? `<p class="note">Ton agent lit les cours activés et n'utilise que les passages utiles à ta question.</p><ul class="docs">${docs.map(d => `<li><label class="bascule"><input type="checkbox" ${d.actif !== false ? 'checked' : ''} data-c="activerDoc" data-id="${d.id}" aria-label="Utiliser ${esc(d.titre)}"><span></span></label><button type="button" data-a="ouvrir" data-n="doc" data-id="${d.id}"><strong>${esc(d.titre)}</strong><small>${TYPES_DOC[d.type]}${d.matiere ? ', ' + esc(nomMatiere(d.matiere)) : ''}, ${pluriel(Math.max(1, Math.round(d.taille / 1800)), 'page', 'pages')} de texte</small></button></li>`).join('')}</ul>` : `<div class="vide"><p>Ajoute tes notes, plans de cours et anciens examens. Ton agent s'appuiera dessus pour planifier, expliquer et t'interroger.</p></div>`}</div>`}
    </div></section>`;
}
const coquilleFil = cle => `<div class="fil" data-fil="${cle}"><div class="messages" aria-live="polite"><div class="tours"></div><div class="direct"></div></div><div class="barre-fil" data-barre="${cle}">${barreFil(cle)}</div><form class="compo" data-f="${cle}">${boutonPhoto(cle)}<textarea id="compo-${cle}" rows="1" placeholder="Écris à ${esc(agent().nom)}" aria-label="Message">${esc(ui.brouillons[cle] || '')}</textarea>${boutonMicro('compo-' + cle)}<button type="submit" class="b plein rond" aria-label="Envoyer">${ico('envoi')}</button></form></div>`;

function peindreFil(cle, suivre) {
  const boite = $(`[data-fil="${CSS.escape(cle)}"] .messages`); if (!boite) return;
  const f = fil(cle), t = tours(cle), [zt, zd] = boite.children, bas = enBas(boite), avant = boite.lus || [];
  const pistes = cle === 'principal' ? [...PISTES, 'Ajoute deux séances cette semaine sur ma matière la moins avancée'] : ['Explique-moi ce sujet simplement', 'Fais-moi un QCM sur ce sujet', 'Donne-moi un exercice', 'Corrige mes notes de séance'];
  const p = f.partiel ? separer(f.partiel) : null;
  /* Seuls les messages qui ont changé sont redessinés : les photos ne clignotent pas et un QCM en cours reste en place. */
  const lus = boite.lus = t.map((m, i) => htmlTour(cle, i, m));
  lus.forEach((x, i) => { if (x === avant[i]) return; const g = document.createElement('template'); g.innerHTML = x; const e = g.content.firstElementChild; typo(e); zt.children[i] ? zt.children[i].replaceWith(e) : zt.append(e); });
  while (zt.children.length > lus.length) zt.lastElementChild.remove();
  const poser = (z, h) => { if (z.lu !== h) { z.lu = h; z.innerHTML = h; typo(z); } };
  if (f.enCours) {
    if (!$('.flux', zd)) { zd.lu = null; zd.innerHTML = '<div class="msg lui"><div class="flux"></div><div class="suite-f"></div></div>'; }
    const nq = p?.ouvert === 'qcm' ? (p.qcm.match(/"choix"/g) || []).length : 0;
    poser($('.flux', zd), p?.texte ? mdVersHtml(p.texte) : '');
    poser($('.suite-f', zd), `${!p?.texte || p.ouvert ? `<div class="pense">${pibble('visage', 'pense')}<p class="reflechit">${p?.ouvert === 'qcm' ? `Écrit ton QCM${nq ? `, question ${nq}` : ''}` : p?.ouvert ? 'Prépare une proposition' : 'Réfléchit'}…</p></div>` : ''}${bouton('arreterFil', 'Arrêter', { i: 'stop', d: { f: cle } })}`);
  } else poser(zd, (t.length ? '' : `<div class="debut">${pibble('visage', 'assis')}<p>${cle === 'principal' ? 'Il connaît tes examens, ton planning et tes cours. Il propose, tu valides.' : 'Pose une question sur la séance en cours.'}</p><div class="pistes">${pistes.map(q => `<button type="button" data-a="envoyerPiste" data-f="${cle}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`)
    + (f.erreur ? `<div class="msg lui erreur"><p>${esc(f.erreur)}</p>${bouton('reessayerFil', 'Réessayer', { d: { f: cle } })}</div>` : ''));
  /* On suit la réponse tant qu'on est en bas. Un nouveau QCM se présente par son début. Le reste du temps, on ne bouge pas. */
  const neuf = f.n !== t.length, dernier = zt.lastElementChild; f.n = t.length;
  if (neuf && t.at(-1)?.qcm && !f.enCours) boite.scrollTop += dernier.getBoundingClientRect().top - boite.getBoundingClientRect().top - 8;
  else if (neuf || (suivre && (bas || !f.partiel)) || (!avant.length && f.haut == null)) boite.scrollTop = boite.scrollHeight;
  else if (!avant.length) boite.scrollTop = f.haut;
}
const enBas = b => b.scrollHeight - b.scrollTop - b.clientHeight < 80;
document.addEventListener('scroll', ev => { const b = ev.target; if (b.matches?.('.messages')) fil(b.parentElement.dataset.fil).haut = enBas(b) ? null : b.scrollTop; }, { capture: true, passive: true });
const htmlTour = (cle, i, m) => m.role === 'user' ? `<div class="msg moi">${photosTour(cle, i, m)}${m.content ? `<p>${esc(m.content).replace(/\n/g, '<br>')}</p>` : ''}</div>`
  : `<div class="msg lui">${mdVersHtml(m.content)}${m.coupe ? '<p class="note">Réponse interrompue.</p>' : ''}${m.qcmRate ? '<p class="note">Ce QCM n’a pas pu être lu. Redemande-le à ton agent.</p>' : ''}${m.actions ? cartePropo(cle, i, m) : ''}${m.qcm ? carteQcm(cle, i, m.qcm) : ''}</div>`;
const cartePropo = (cle, i, m) => !m.actions.length ? '<p class="note">Cette proposition ne contenait aucun changement applicable.</p>'
  : `<div class="propo"><strong>${resumeActions(m.actions)}</strong>${m.etat === 'attente' ? `<div>${bouton('examiner', 'Examiner', { c: 'plein', d: { f: cle, i } })}${bouton('refuser', 'Refuser', { d: { f: cle, i } })}</div>` : `<span>${m.etat === 'appliquee' ? 'Appliquée' : 'Refusée'}</span>`}</div>`;
function resumeActions(a, fait) {
  const n = o => a.filter(x => x.op === o).length, l = [], v = a.find(x => x.op === 'vider')?.ids.length, dit = (k, verbe, participe) => { if (k) l.push(`${pluriel(k, 'séance', 'séances')} ${fait ? participe + (k > 1 ? 'es' : 'e') : 'à ' + verbe}`); };
  dit(v, 'remplacer', 'retiré'); dit(n('ajouter'), 'ajouter', 'ajouté'); dit(n('deplacer'), 'déplacer', 'déplacé'); dit(n('supprimer'), 'supprimer', 'supprimé');
  if (n('matiere')) l.push(`${pluriel(n('matiere'), 'matière', 'matières')} ${fait ? 'enregistrée' : 'trouvée'}${n('matiere') > 1 ? 's' : ''}`);
  return l.join(', ');
}

/* Espaces insécables devant la ponctuation double française. */
function typo(racine) {
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; if (/ [:;?!»]|« /.test(n.data) && !n.parentElement.closest('textarea,pre,code')) n.data = n.data.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
}

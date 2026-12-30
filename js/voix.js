'use strict';
/* Parler au lieu d'écrire. Trois moyens, du plus direct au plus sûr : la dictée de Claude (ordinateur), la reconnaissance vocale du navigateur (Safari),
   puis le micro du clavier, qui marche partout sur iPad. Le texte dicté reste modifiable, et rien ne part sans un geste de l'étudiant. */

const Reconnaissance = window.SpeechRecognition || window.webkitSpeechRecognition;
let dictee = null, ecoute = null;
const langueVoix = () => /^fr/i.test(navigator.language) ? navigator.language : 'fr-FR';
const moyenVoix = () => dictee ? 'claude' : Reconnaissance && memoire.lire('voix') !== 'clavier' ? 'navigateur' : 'clavier';
const CONSIGNE_ORALE = " La réponse a été dictée à voix haute : ignore l'orthographe, la ponctuation, les hésitations et les mots visiblement mal transcrits.";

/* « texte » vide : bouton rond, pour les barres étroites. */
function boutonMicro(champ, texte = '') {
  const ici = ecoute?.champ === champ;
  return `<button type="button" class="b micro ${texte ? '' : 'rond'} ${ici ? 'ecoute' : ''}" data-a="parler" data-champ="${esc(champ)}" data-texte="${esc(texte)}" aria-pressed="${ici}" ${texte ? '' : `aria-label="${ici ? 'Arrêter la dictée' : 'Parler'}"`}>${ico(ici ? 'stop' : 'micro')}${texte ? `<span>${!ici ? texte : ecoute.pret ? 'Je t’écoute… Arrêter' : 'Activation… Annuler'}</span>` : ''}</button>`;
}
const peindreMicros = () => $$('.micro').forEach(b => { const avait = b === document.activeElement, t = document.createElement('template'); t.innerHTML = boutonMicro(b.dataset.champ, b.dataset.texte); const n = t.content.firstChild; b.replaceWith(n); if (avait) n.focus({ preventScroll: true }); });

function ecrireVoix() {
  const e = $('#' + CSS.escape(ecoute.champ)); if (!e || e.readOnly) return lacherVoix();
  const t = (ecoute.dit + ecoute.encours).replace(/^\s+/, '');
  e.value = ecoute.base + (ecoute.base && t && !/\s$/.test(ecoute.base) ? ' ' : '') + t;
  e.dispatchEvent(new Event('input', { bubbles: true })); e.scrollTop = e.scrollHeight;
}
function finVoix() { if (!ecoute) return; clearTimeout(ecoute.garde); ecoute = null; peindreMicros(); }
/* Arrêt demandé avec le bouton : les derniers mots arrivent encore. */
function arreterVoix() {
  if (!ecoute) return; const moi = ecoute;
  moi.moyen === 'claude' ? dictee.stop().catch(() => {}) : moi.reco.stop();
  moi.garde = setTimeout(() => { if (ecoute === moi) finVoix(); }, 4000);
}
/* L'étudiant est passé à autre chose : ce qui arrive ensuite est ignoré. */
function lacherVoix() { const moi = ecoute; if (!moi) return; finVoix(); try { moi.moyen === 'claude' ? dictee.stop().catch(() => {}) : moi.reco.abort(); } catch { /* déjà arrêtée */ } }

function parler(champ) {
  if (ecoute) { const meme = ecoute.champ === champ; meme ? arreterVoix() : lacherVoix(); if (meme) return; }
  const e = $('#' + CSS.escape(champ)); if (!e || e.readOnly) return;
  if (champ === 'reponse-ouverte' && quiz) quiz.oral = true; if (champ === 'lecon-reponse' && lc) lc.oral = true;
  const moyen = moyenVoix(); if (moyen === 'clavier') return aideClavier(champ);
  const moi = ecoute = { champ, moyen, base: e.value, dit: '', encours: '', saut: 0, recus: 0, pret: false };
  if (moyen === 'claude') dictee.start(/^fr/i.test(navigator.language) ? {} : { language: 'fr' }).catch(x => echecVoix(x?.code, moi));
  else {
    if (memoire.lire('voix') !== 'ok') garderReprise(champ);
    const r = moi.reco = new Reconnaissance(); Object.assign(r, { lang: langueVoix(), continuous: true, interimResults: true });
    r.onaudiostart = () => { memoire.ecrire('voix', 'ok'); memoire.ecrire('voix-reprise', null); if (ecoute === moi) { moi.pret = true; peindreMicros(); } };
    r.onresult = ev => {
      if (ecoute !== moi) return;
      const l = [...ev.results]; moi.recus = l.length; const suite = l.slice(moi.saut), mots = f => suite.filter(x => !!x.isFinal === f).map(x => x[0].transcript.trim()).filter(Boolean).join(' ');
      moi.dit = mots(true); moi.encours = mots(false); if (moi.dit && moi.encours) moi.encours = ' ' + moi.encours; ecrireVoix();
    };
    r.onerror = ev => echecVoix(ev.error, moi); r.onend = () => { if (ecoute === moi) finVoix(); };
    try { r.start(); } catch { return echecVoix('start', moi); }
  }
  peindreMicros();
}
/* Une correction au clavier pendant la dictée devient le nouveau point de départ. */
document.addEventListener('input', ev => { if (ecoute && ev.isTrusted && ev.target.id === ecoute.champ) Object.assign(ecoute, { base: ev.target.value, dit: '', encours: '', saut: ecoute.recus }); });
document.addEventListener('click', ev => { const b = ecoute && ev.target.closest?.('[data-a]'); if (b && b.dataset.a !== 'parler') lacherVoix(); }, true);
document.addEventListener('submit', () => lacherVoix(), true);
document.addEventListener('visibilitychange', () => { if (document.hidden) arreterVoix(); });

function aideClavier(champ, debut = '') {
  $('#' + CSS.escape(champ))?.focus();
  const tactile = matchMedia('(pointer:coarse)').matches, texte = tactile ? `${debut}Touche le micro du clavier de ton iPad, puis parle : ton texte s'écrit ici.` : `${debut}Écris ta réponse, ou utilise la dictée de ton ordinateur.`;
  Reconnaissance ? toast(texte, 'Réessayer le micro', () => { memoire.ecrire('voix', null); parler(champ); }) : toast(texte);
}
function echecVoix(code, moi) {
  if (['stopped', 'aborted'].includes(code)) return ecoute === moi && finVoix();
  if (ecoute === moi) finVoix();
  if (['not-allowed', 'service-not-allowed'].includes(code)) {
    /* Après un accord, Claude recharge la page : on attend un instant avant de conclure à un refus. */
    setTimeout(() => { memoire.ecrire('voix-reprise', null); memoire.ecrire('voix', 'clavier'); aideClavier(moi.champ, "Le micro n'est pas disponible ici. "); }, 1500); return;
  }
  memoire.ecrire('voix-reprise', null);
  if (code === 'not_granted') { dictee = null; memoire.ecrire('voix', 'clavier'); return aideClavier(moi.champ, "Le micro n'est pas autorisé. "); }
  if (code === 'unavailable') { dictee = null; return aideClavier(moi.champ); }
  toast({ dismissed: 'Le micro n’est pas encore activé. Touche le bouton pour réessayer.', 'no-speech': 'Je n’ai rien entendu. Rapproche-toi et réessaie.', 'audio-capture': 'Aucun micro trouvé sur cet appareil.', rate_limited: 'Trop de dictées à la suite. Réessaie dans un instant.' }[code] || 'La dictée s’est interrompue. Ton texte est gardé.');
}

/* ---------- Reprise après l'accord donné au micro, qui recharge la page ---------- */
function garderReprise(champ) { sauverNotes.flush?.(); memoire.ecrire('voix-reprise', { t: Date.now(), champ, vue: ui.vue, seance: ui.seance, panneau: ui.panneau, brouillons: ui.brouillons, quiz: quiz && { ...quiz, attente: false }, dlg: dlg && dlg.nom !== 'attente' ? dlg : null, valeurs: dlg ? lireForm() : null }); }
function reprendreVoix() {
  const r = memoire.lire('voix-reprise'); if (!r) return; memoire.ecrire('voix-reprise', null);
  if (!(Date.now() - r.t < 120000)) return;
  Object.assign(ui.brouillons, r.brouillons || {});
  const q = r.quiz?.ids?.some(id => r.quiz.erreurs ? carteDErreur(id) : S.cartes.has(id)) ? r.quiz : null;
  if (r.seance && S.seances.has(r.seance)) { demarrerSeance(r.seance); ui.panneau = r.panneau; if (q?.lieu === 'seance') quiz = q; peindrePanneau(); }
  else { if (q) { ui.vue = 'cartes'; quiz = q; } rendre(true); }
  if (r.dlg && D[r.dlg.nom]) { ouvrir(r.dlg.nom, r.dlg.args); remplirForm(r.valeurs); }
  toast('Le micro est prêt. Touche-le pour parler.');
}
window.claude?.use?.('dictation').then(d => {
  if (!d) return; dictee = d; const mienne = () => ecoute?.moyen === 'claude';
  d.onPartial(({ text }) => { if (mienne()) { ecoute.encours = ecoute.dit && text && !/^\s/.test(text) ? ' ' + text : text; ecrireVoix(); } });
  d.onFinal(({ text }) => { if (mienne()) { ecoute.dit += text; ecoute.encours = ''; ecrireVoix(); } });
  d.onState(({ state, reason }) => { if (mienne() && state === 'listening') { ecoute.pret = true; peindreMicros(); } if (state !== 'idle' || !mienne()) return; if (['not_granted', 'unavailable', 'rate_limited', 'upstream_error'].includes(reason)) echecVoix(reason, ecoute); else finVoix(); });
}).catch(() => {});

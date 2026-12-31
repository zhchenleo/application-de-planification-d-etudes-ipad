'use strict';
/* Noyau : utilitaires, dates locales, et magasin de données.
   Trois modes de stockage : « db » (espace privé de l'utilisateur, suivi sur tous ses appareils),
   « local » (cet appareil seulement) et « demo » (mémoire, rien n'est enregistré). */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const borne = (n, a, b) => Math.min(b, Math.max(a, n));
const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
const attendre = (f, ms) => { let t, arg; const g = (...a) => { arg = a; clearTimeout(t); t = setTimeout(() => { t = null; f(...arg); }, ms); }; g.flush = () => { if (t) { clearTimeout(t); t = null; f(...arg); } }; return g; };

/* ---------- Dates : toujours locales, au format AAAA-MM-JJ ---------- */
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const jour = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
const plus = (s, n) => { const d = jour(s); d.setDate(d.getDate() + n); return iso(d); };
const ecart = (a, b) => Math.round((jour(b) - jour(a)) / 864e5);
const auj = () => iso(new Date());
const lundi = s => plus(s, -((jour(s).getDay() + 6) % 7));
const enMin = h => { const [a, b] = String(h).split(':').map(Number); return a * 60 + (b || 0); };
const enHeure = m => `${p2(Math.floor(m / 60))}:${p2(Math.round(m % 60))}`;
const maintenantMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const dateValide = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && iso(jour(s)) === s;
const heureValide = s => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s || '');
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const fDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr', o).format(jour(s));
const fCourt = s => fDate(s, { weekday: 'short', day: 'numeric', month: 'short' });
const fDuree = m => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + p2(m % 60) : ''}`; };
const dansJours = n => n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : n > 0 ? `dans ${n} jours` : n === -1 ? 'hier' : `il y a ${-n} jours`;

/* ---------- Stockage local, tolérant aux navigateurs qui le refusent ---------- */
/* L'application s'appelait « Étude » : ce qui a été mémorisé sous l'ancien nom reste lu, puis passe au nouveau à la première écriture. */
const CLE = 'pibble-study.', ANCIENNE_CLE = 'etude.';
const memoire = {
  lire(k) { try { return JSON.parse(localStorage.getItem(CLE + k) ?? localStorage.getItem(ANCIENNE_CLE + k)); } catch { return null; } },
  ecrire(k, v) {
    try {
      const avant = localStorage.getItem(ANCIENNE_CLE + k); localStorage.removeItem(ANCIENNE_CLE + k);
      if (v == null) localStorage.removeItem(CLE + k);
      else try { localStorage.setItem(CLE + k, JSON.stringify(v)); }
      catch (e) { if (avant != null) localStorage.setItem(ANCIENNE_CLE + k, avant); throw e; }      // espace plein : rien n'est perdu
      return true;
    } catch { return false; }
  }
};

/* ---------- Magasin ---------- */
const COLLECTIONS = ['matieres', 'seances', 'lecons', 'cartes', 'erreurs', 'series', 'chapitres', 'documents', 'reglages', 'chats'];
const S = Object.fromEntries(COLLECTIONS.map(c => [c, new Map()]));

const magasin = {
  mode: 'chargement', db: null, base: null, confirme: new Set(), lent: false, erreur: null,
  file: new Map(), surChange: () => {}, surSauvegarde: () => {}, textesMem: new Map(),
  sauvegarde: { etat: 'pret', enCours: 0, heure: null },

  majSauvegarde(etat, enCours = this.sauvegarde.enCours) {
    this.sauvegarde = { etat, enCours, heure: etat === 'ok' ? enHeure(maintenantMin()) : this.sauvegarde.heure };
    this.surSauvegarde(this.sauvegarde);
  },

  pret() { return this.mode === 'local' || this.mode === 'demo' || (this.mode === 'db' && this.confirme.size === COLLECTIONS.length); },
  col(c) { return this.db.collection(`${this.base}/${c}`); },

  async ouvrir() {
    if (!window.claude?.use) return this.ouvrirLocal();
    const minuteur = setTimeout(() => { this.lent = true; this.surChange('etat'); }, 10000);
    const [db, user] = await Promise.all([claude.use('db').catch(() => null), claude.use('user').catch(() => null)]);
    const id = db && user ? await user.id().catch(() => null) : null;
    if (!db || !id) { clearTimeout(minuteur); this.lent = false; return this.ouvrirLocal(); }
    if (this.mode === 'demo') { clearTimeout(minuteur); return; }
    this.db = db; this.base = `data/users/${id}/lists`; this.mode = 'db';
    for (const c of COLLECTIONS) {
      this.col(c).onSnapshot(snap => {
        if (this.mode !== 'db') return;
        S[c] = new Map(snap.docs.map(d => [d.id, { ...d.data(), id: d.id }]));
        /* Un changement encore en cours d'envoi est plus récent que la copie reçue : il reste prioritaire. */
        for (const [cle, f] of this.file) if (cle.startsWith(c + '/')) { const id = cle.slice(c.length + 1); f.corps ? S[c].set(id, { ...f.corps, id }) : S[c].delete(id); }
        if (!snap.metadata.fromCache && !this.confirme.has(c)) {
          this.confirme.add(c);
          if (this.pret()) { clearTimeout(minuteur); this.lent = false; this.surChange('etat'); }
        }
        this.surChange(c);
      }, e => { clearTimeout(minuteur); this.erreur = e.code; this.surChange('etat'); });
    }
  },

  ouvrirLocal() {
    if (this.mode === 'demo') return;
    this.mode = 'local';
    for (const c of COLLECTIONS) S[c] = new Map(Object.entries(memoire.lire('c.' + c) || {}));
    this.surChange('etat');
  },

  peutEcrire() {
    if (this.pret() && !this.erreur) return true;
    toast(this.erreur ? "Tes données ne sont plus joignables. Recharge l'application." : 'Synchronisation en cours, réessaie dans un instant.');
    return false;
  },

  /* Un document = un élément. Les écritures d'un même document se suivent, la plus récente gagne. */
  ecrire(c, id, obj) {
    if (!this.peutEcrire()) return false;
    const { id: _, ...corps } = obj;
    S[c].set(id, { ...corps, id });
    this.surChange(c);
    this.persister(c, id, corps);
    return true;
  },
  modifier(c, id, champs) { const o = S[c].get(id); return o ? this.ecrire(c, id, { ...o, ...champs }) : false; },
  effacer(c, id) {
    if (!this.peutEcrire()) return false;
    S[c].delete(id); this.surChange(c); this.persister(c, id, null); return true;
  },

  persister(c, id, corps) {
    if (this.mode === 'demo') return;
    if (this.mode === 'local') {
      if (!memoire.ecrire('c.' + c, Object.fromEntries(S[c]))) {
        this.majSauvegarde('erreur');
        toast("L'espace de cet appareil est plein : ce changement n'est pas enregistré.");
      } else this.majSauvegarde('ok');
      return;
    }
    const cle = c + '/' + id, f = this.file.get(cle);
    const propre = corps && JSON.parse(JSON.stringify(corps));
    if (f) { f.suivant = { corps: propre }; f.corps = propre; return; }
    const etat = { suivant: { corps: propre }, corps: propre };
    this.file.set(cle, etat);
    this.majSauvegarde('en_cours', this.sauvegarde.enCours + 1);
    (async () => {
      let ok = true;
      while (etat.suivant) {
        const { corps: x } = etat.suivant; etat.suivant = null;
        const ref = this.col(c).doc(id), op = () => x ? ref.set(x) : ref.delete();
        try { await op(); }
        catch (e) {
          if (e.code === 'unavailable') { await new Promise(r => setTimeout(r, 800 + Math.random() * 800)); try { await op(); continue; } catch (e2) { e = e2; } }
          ok = false;
          toast(e.code === 'quota_exceeded' ? "Ton espace est plein : supprime d'anciens cours pour continuer." : "Un changement n'a pas pu être enregistré. Vérifie ta connexion.");
        }
      }
      this.file.delete(cle);
      const reste = Math.max(0, this.sauvegarde.enCours - 1);
      this.majSauvegarde(!ok ? 'erreur' : reste ? 'en_cours' : 'ok', reste);
    })();
  },

  /* Textes des cours : découpés en parts, lus seulement quand l'agent en a besoin. */
  async ecrireTexte(docId, texte) {
    const PART = 60000, parts = [];
    for (let i = 0; i < texte.length; i += PART) parts.push(texte.slice(i, i + PART));
    this.textesMem.set(docId, texte);
    if (this.mode === 'local' && !memoire.ecrire('t.' + docId, texte)) throw { code: 'quota_exceeded' };
    if (this.mode === 'db') for (let i = 0; i < parts.length; i++) await this.col('textes').doc(`${docId}-${i}`).set({ t: parts[i] });
    return parts.length;
  },
  async lireTexte(docId) {
    if (this.textesMem.has(docId)) return this.textesMem.get(docId);
    let t = '';
    if (this.mode === 'local') t = memoire.lire('t.' + docId) || '';
    if (this.mode === 'db') {
      const n = S.documents.get(docId)?.parts || 0;
      const parts = await Promise.all(Array.from({ length: n }, (_, i) => this.col('textes').doc(`${docId}-${i}`).get()));
      t = parts.map(p => p.exists ? p.data().t : '').join('');
    }
    this.textesMem.set(docId, t);
    return t;
  },
  async effacerTexte(docId, n) {
    this.textesMem.delete(docId);
    if (this.mode === 'local') memoire.ecrire('t.' + docId, null);
    if (this.mode === 'db') for (let i = 0; i < n; i++) await this.col('textes').doc(`${docId}-${i}`).delete().catch(() => {});
  }
};

/* ---------- Accès métier ---------- */
/* Teintes validées pour le contraste et le daltonisme sur fond crème ; le nom accompagne toujours la couleur. */
const TEINTES = ['#3574b0', '#cf8f2e', '#7556b5', '#5c9a4a', '#a8456e', '#4aa0c8', '#945a18', '#77726a'];
const teinte = m => TEINTES[(m?.teinte ?? 7) % TEINTES.length];
const MAITRISE = ['Non évalué', 'Fragile', 'En cours', 'Correct', 'Solide', 'Maîtrisé'];

const matieres = () => [...S.matieres.values()].sort((a, b) => (a.examDate || '9').localeCompare(b.examDate || '9') || a.nom.localeCompare(b.nom));
const examens = () => matieres().filter(m => m.examDate && m.examDate >= auj());
const seances = () => [...S.seances.values()].sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
const nomMatiere = id => S.matieres.get(id)?.nom || 'Sans matière';
const finDe = s => enMin(s.debut) + s.duree;
const etatDe = s => s.etat === 'faite' ? 'faite'
  : (s.date < auj() || (s.date === auj() && finDe(s) < maintenantMin())) && !(typeof mn !== 'undefined' && mn?.seanceId === s.id) ? 'manquee' : 'prevue';
/* Temps passé dans les leçons et les cartes en dehors d'une séance, relevé à la minute (voir parcours.js). */
const tempsLibre = () => Object.entries(S.reglages.get('temps')?.jours || {}).flatMap(([date, l]) => Object.entries(l).map(([matiere, minutes]) => ({ date, matiere, minutes })));
const minutesFaites = f => [...seances().filter(s => s.etat === 'faite'), ...tempsLibre()].filter(f).reduce((t, s) => t + (s.minutes ?? s.duree), 0);
const maitriseDe = m => {
  const notes = (m.sujets || []).map(s => s.maitrise).filter(Boolean);
  return notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : (m.maitrise || 0);
};
const cartesDues = (f = () => true) => [...S.cartes.values()].filter(c => c.due <= auj() && f(c)).sort((a, b) => a.due.localeCompare(b.due) || (a.boite - b.boite));

const DISPOS_DEFAUT = {
  jours: { 1: [['18:00', '21:00']], 2: [['18:00', '21:00']], 3: [['18:00', '21:00']], 4: [['18:00', '21:00']], 5: [], 6: [['10:00', '12:00'], ['14:00', '17:00']], 0: [['14:00', '18:00']] },
  duree: 60, pause: 15, maxJour: 240
};
const dispos = () => ({ ...DISPOS_DEFAUT, ...S.reglages.get('dispos') });
const AGENT_DEFAUT = { nom: 'Mon agent', consignes: '', ton: 'bienveillant', longueur: 'court', chercher: true };
const agent = () => ({ ...AGENT_DEFAUT, ...S.reglages.get('agent') });

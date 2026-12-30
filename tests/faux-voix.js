// Faux micros, choisis par sessionStorage : « claude », « navigateur », « refuse » ou « rien ».
(() => {
  const moyen = sessionStorage.getItem('voix-test') || 'rien';
  delete window.webkitSpeechRecognition; delete window.SpeechRecognition; window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
  if (moyen === 'claude') {
    const f = { partiel: [], final: [], etat: [] }, v = window.__voix = { appels: 0, refus: '', partiel: text => f.partiel.forEach(g => g({ text })), final: text => f.final.forEach(g => g({ text })), etat: (state, reason) => f.etat.forEach(g => g({ state, reason })) };
    const ajouter = l => g => { l.push(g); return () => {}; };
    window.__dictee = { start() { v.appels++; if (!navigator.userActivation.isActive) return Promise.reject({ code: 'no_gesture' }); v.etat('starting'); if (v.refus) { v.etat('idle', v.refus); return Promise.reject({ code: v.refus }); } return Promise.resolve(); }, stop: () => Promise.resolve(), active: () => false, onPartial: ajouter(f.partiel), onFinal: ajouter(f.final), onState: ajouter(f.etat) };
  }
  if (moyen === 'navigateur' || moyen === 'refuse') window.webkitSpeechRecognition = class {
    start() { window.__reco = this; if (moyen === 'refuse') setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); this.onend?.(); }, 20); else if (!window.__muet) this.onaudiostart?.(); }
    entendre(l) { this.onresult({ results: l.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal })) }); }
    stop() { setTimeout(() => this.onend?.(), 10); } abort() { this.onend?.(); }
  };
})();

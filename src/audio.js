// Suoni sintetizzati: motori, rotolamento, campana, porte, annunci.
export class Sound {
  start() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = .7; this.out.connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.out); s.start(); return { b, g }; };
    this.roll = noise('lowpass', 180, .7); this.hiss = noise('bandpass', 2400, 1.2); this.city = noise('lowpass', 420, .3); this.city.g.gain.value = .018; this.nb = nb; this.rain = noise('highpass', 1900, .4); this.rain.g.gain.value = this.wet ? .03 : 0;
    this.mot = [1, 2.01, 3.5].map((k, i) => { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = 0; o.connect(f).connect(g).connect(this.out); o.start(); return { o, g, k, w: [.05, .05, .02][i] }; });
  }
  set muted(m) { this.m = m; if (this.out) this.out.gain.value = m ? 0 : .7; if (m) window.speechSynthesis?.cancel(); }
  get muted() { return !!this.m; }
  update(v, a, curve, near = 1) { // near: 1 a bordo, meno per un tram che passa lontano
    if (!this.c) return; const t = this.c.currentTime, L = Math.min(1, Math.abs(a) / 1.1);
    for (const m of this.mot) { m.o.frequency.setTargetAtTime((45 + v * 31) * m.k, t, .05); m.g.gain.setTargetAtTime(v > .05 ? m.w * (.25 + L) * Math.min(1, v / 1.5) * near : 0, t, .08); }
    this.roll.g.gain.setTargetAtTime(Math.min(.34, v * .024) * near, t, .1); this.roll.b.frequency.setTargetAtTime(120 + v * 26, t, .1); this.hiss.g.gain.setTargetAtTime(Math.min(.05, curve * v * .16), t, .15);
  }
  set raining(v) { this.wet = v; this.rain?.g.gain.setTargetAtTime(v ? .03 : 0, this.c.currentTime, .4); }
  tone(f, t0, len, vol, type = 'sine') { const c = this.c; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len); }
  bell() { for (const d of [0, .24]) for (const [f, v, l] of [[1180, .2, .9], [2790, .1, .5], [3960, .05, .3]]) this.tone(f, d, l, v); }
  doors(open) { for (let i = 0; i < (open ? 2 : 4); i++) this.tone(open ? [660, 880][i] : 980, i * .2, .18, .07, 'triangle'); const c = this.c; if (!c) return; const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.nb; b.type = 'bandpass'; b.frequency.value = 900; g.gain.setValueAtTime(.09, c.currentTime + .4); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + 1.5); s.connect(b).connect(g).connect(this.out); s.start(c.currentTime + .4); s.stop(c.currentTime + 1.6); }
  say(l, intro, name = '') { // l'annuncio nella lingua scelta, il nome della fermata sempre con la voce italiana se c'è
    const S = window.speechSynthesis; if (this.m || !S) return;
    try { const V = S.getVoices(), voice = k => V.find(v => v.lang.toLowerCase().startsWith(k)); S.cancel();
      for (const [text, k] of l === 'it' ? [[`${intro} ${name}`.trim(), 'it']] : [[intro, l], [name, voice('it') || !V.length ? 'it' : l]]) { if (!text) continue; const v = voice(k); if (!v && V.length) continue; const u = new SpeechSynthesisUtterance(text); u.lang = k === 'it' ? 'it-IT' : 'en-GB'; if (v) u.voice = v; u.rate = .96; u.volume = .8; S.speak(u); } } catch { }
  }
}

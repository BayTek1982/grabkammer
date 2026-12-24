// Alle Geräusche werden selbst erzeugt (keine Tondateien): Stille mit leisem Grundton, Fackelknistern, Schritte auf Staub und Stein,
// oben an der Treppe etwas Nachtwind. Kurzer, dumpfer Nachhall wie in einer kleinen Felskammer.
export class Ton {
  constructor() { this.fertig = false; this.stumm = false; this.weg = 0; this.bein = 1; }
  start(fackeln) {
    if (this.fertig) { this.ctx.resume?.(); return; } this.fertig = true;
    const c = this.ctx = new AudioContext(), z = Math.random, sr = c.sampleRate; this.haupt = c.createGain(); this.haupt.gain.value = this.stumm ? 0 : 0.9;
    const grenze = c.createDynamicsCompressor(); grenze.threshold.value = -10; grenze.ratio.value = 5; this.haupt.connect(grenze).connect(c.destination);
    // Nachhall: 0,9 s, hohe Töne verschwinden schnell
    const n = sr * 0.9 | 0, h = c.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let t = 0; for (let i = 0; i < n; i++) { const s = i / sr; t += ((z() * 2 - 1) - t) * (0.5 - Math.min(0.42, s * 0.9)); d[i] = t * Math.exp(-s * 6.5) * (s < 0.006 ? 0 : 1); } for (const e of [0.011, 0.019, 0.027, 0.041]) d[(e + z() * 0.003) * sr | 0] += 0.6; }
    this.hall = c.createConvolver(); this.hall.buffer = h; const hg = c.createGain(); hg.gain.value = 0.5; this.hall.connect(hg).connect(this.haupt);
    // Rauschen als Rohstoff
    const r = this.rausch = c.createBuffer(1, sr * 5, sr), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = z() * 2 - 1;
    const naht = sr * 0.3 | 0; for (let i = 0; i < naht; i++) { const a = i / naht; d[i] = d[i] * Math.sqrt(a) + d[d.length - naht + i] * Math.sqrt(1 - a); }
    const band = (puffer, typ, f, q, laut, ende) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = puffer; s.loop = true; if (ende) s.loopEnd = ende; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = laut; s.connect(b).connect(g).connect(p).connect(this.haupt); s.start(0, z() * 3); return { g, p, b }; };
    this.grund = band(r, 'lowpass', 90, 0.7, 0.05, 4.7); this.wind = [band(r, 'lowpass', 240, 0.6, 0, 4.7), band(r, 'bandpass', 700, 6, 0, 4.7)];
    for (const [i, w] of this.wind.entries()) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 0.07 + i * 0.05; g.gain.value = w.b.frequency.value * 0.25; o.connect(g).connect(w.b.frequency); o.start(); }
    // Knistern: leises Fauchen und unregelmäßige kurze Knackser
    const kn = c.createBuffer(1, sr * 6, sr), e = kn.getChannelData(0); let tief = 0; for (let i = 0; i < e.length; i++) { tief += ((z() * 2 - 1) - tief) * 0.04; e[i] = tief * 1.4 * (0.7 + 0.3 * Math.sin(i / sr * 5.3) * Math.sin(i / sr * 1.7)); }
    for (let k = 0; k < 150; k++) { const a = z() * (e.length - 2500) | 0, st = 0.25 + z() * z() * 1.2, l = 60 + z() * 900 | 0; for (let i = 0; i < l; i++) e[a + i] += (z() * 2 - 1) * st * Math.exp(-i / l * 6); }
    this.fackeln = fackeln.map(f => ({ ...f, ...band(kn, 'bandpass', 1400, 0.5, 0) }));
  }
  laut(an) { this.stumm = !an; if (this.fertig) this.haupt.gain.setTargetAtTime(an ? 0.9 : 0, this.ctx.currentTime, 0.05); }
  stoss(zu, t, dauer, typ, f, q, laut, anstieg = 0.003) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0002, t + dauer); s.connect(b).connect(g).connect(zu); s.start(t, Math.random() * 4, dauer + 0.05); }
  schritt(stein, kraft) {
    const c = this.ctx, t = c.currentTime + 0.01, e = c.createGain(), p = c.createStereoPanner(), h = c.createGain(); this.bein = -this.bein; p.pan.value = this.bein * 0.12; h.gain.value = stein ? 0.8 : 0.45; e.connect(p).connect(this.haupt); e.connect(h).connect(this.hall);
    const v = 0.85 + Math.random() * 0.3;
    if (stein) { this.stoss(e, t, 0.07, 'lowpass', 420 * v, 1, 0.5 * kraft); this.stoss(e, t, 0.035, 'bandpass', 2300 * v, 1.5, 0.12 * kraft); this.stoss(e, t + 0.05, 0.12, 'bandpass', 3600, 0.7, 0.03 * kraft, 0.02); }
    else { this.stoss(e, t, 0.09, 'lowpass', 260 * v, 0.8, 0.42 * kraft); this.stoss(e, t + 0.01, 0.2, 'bandpass', 2800 * v, 0.6, 0.075 * kraft, 0.03); this.stoss(e, t + 0.09, 0.16, 'highpass', 5200, 0.5, 0.02 * kraft, 0.04); }
  }
  // jedes Bild: Lautstärken nach Ort, Schritte nach zurückgelegtem Weg
  bild(L, kamera) {
    if (!this.fertig) return; const c = this.ctx, t = c.currentTime;
    for (const f of this.fackeln) { const dx = f.x - kamera.position.x, dy = f.y - kamera.position.y, dz = f.z - kamera.position.z, d = Math.hypot(dx, dy, dz), q = Math.cos(L.gier) * dx - Math.sin(L.gier) * dz; f.g.gain.setTargetAtTime(Math.min(0.5, 0.36 / (0.5 + d * d * 0.55)), t, 0.08); f.p.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, q / (d + 0.5))), t, 0.08); }
    const aussen = Math.max(0, Math.min(1, (L.z - 7) / 8)); this.wind[0].g.gain.setTargetAtTime(0.02 + aussen * 0.2, t, 0.3); this.wind[1].g.gain.setTargetAtTime(aussen * 0.03, t, 0.3);
    const stein = ['Treppe', 'Podest', 'Stufe', ''].includes(L.ort), tempo = Math.hypot(L.vx, L.vz), weite = L.geduckt ? 0.5 : tempo > 2.5 ? 1.0 : 0.72;
    if (L.amBoden && L.weg - this.weg > weite) { this.weg = L.weg; this.schritt(stein, L.geduckt ? 0.5 : tempo > 2.5 ? 1.2 : 0.85); }
    if (L.amBoden && !this.unten && this.fall < -2.2) this.schritt(stein, 1.5); this.unten = L.amBoden; if (!L.amBoden) this.fall = L.vy;
  }
}

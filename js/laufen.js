// Zu Fuß durch das Grab: reine Rechnung ohne Bild, damit das Prüfskript sie direkt testen kann.
import { M, boden, hindernisse } from './masse.js';

const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
export class Laeufer {
  constructor() {
    const s = M.start;
    Object.assign(this, { x: s.x, z: s.z, y: boden(s.x, s.z).y, vy: 0, vx: 0, vz: 0, gier: s.gier, nick: s.nick, auge: M.auge, weg: 0, amBoden: true, geduckt: false, beruehrt: '', ort: '' });
    this.hindernisse = hindernisse();
  }
  // Darf der Körpermittelpunkt hier stehen? Rand des Körpers darf nicht im Fels, auf einer zu hohen Kante oder in einem Gegenstand sein.
  frei(x, z, geduckt) {
    const mitte = boden(x, z); if (!mitte) return 'Fels';
    if (mitte.y - this.y > M.stufe) return 'Kante';
    if (mitte.decke - Math.max(mitte.y, this.y) < (geduckt ? M.koerperGeduckt : M.koerper)) return 'niedrig';
    for (const [c, s] of RING) { const b = boden(x + c * M.radius, z + s * M.radius); if (!b) return 'Fels'; if (b.y - this.y > M.stufe) return 'Kante'; }
    for (const h of this.hindernisse) {
      if (h.typ === 'kreis') { if (Math.hypot(x - h.x, z - h.z) < h.r + M.radius) return h.name; }
      else { const nx = Math.max(h.x0, Math.min(x, h.x1)), nz = Math.max(h.z0, Math.min(z, h.z1)); if (Math.hypot(x - nx, z - nz) < M.radius) return h.name; }
    }
    return '';
  }
  // e: { vor, seite (je -1..1), rennen, ducken, springen }
  schritt(dt, e) { while (dt > 1e-6) { const d = Math.min(dt, 1 / 60); this.teil(d, e); dt -= d; } }
  teil(dt, e) {
    const hier = boden(this.x, this.z);
    this.geduckt = !!e.ducken || hier.decke - Math.max(hier.y, this.y) < M.koerper;   // unter einem niedrigen Sturz bleibt man unten
    const tempo = this.geduckt ? 0.9 : e.rennen ? 3.6 : 1.6;
    const n = Math.hypot(e.vor, e.seite) || 1, k = Math.min(1, Math.hypot(e.vor, e.seite)) / n;
    const s = Math.sin(this.gier), c = Math.cos(this.gier);
    const zx = (-s * e.vor + c * e.seite) * k * tempo, zz = (-c * e.vor - s * e.seite) * k * tempo;
    const f = 1 - Math.exp(-dt * (this.amBoden ? 10 : 2));
    this.vx += (zx - this.vx) * f; this.vz += (zz - this.vz) * f;
    const ax = this.x, az = this.z, nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    let grund = this.frei(nx, nz, this.geduckt);
    if (!grund) { this.x = nx; this.z = nz; }
    else {   // an der Wand entlang gleiten
      const gx = this.frei(nx, this.z, this.geduckt), gz = this.frei(this.x, nz, this.geduckt);
      if (!gx) { this.x = nx; this.vz = 0; } else if (!gz) { this.z = nz; this.vx = 0; } else { this.vx = 0; this.vz = 0; }
    }
    this.beruehrt = grund; this.weg += Math.hypot(this.x - ax, this.z - az);
    const b = boden(this.x, this.z); this.ort = b.name;
    if (this.y < b.y - 1e-4 && this.vy <= 0) { this.y = Math.min(b.y, this.y + 2.6 * dt); this.vy = 0; this.amBoden = true; }   // Stufe hochsteigen
    else {
      if (this.amBoden && e.springen && b.decke - this.y > 2.3) { this.vy = 2.6; this.amBoden = false; }
      this.vy -= 9.81 * dt; this.y += this.vy * dt;
      if (this.vy <= 0 && this.y <= b.y + 1e-4) { this.y = b.y; this.vy = 0; this.amBoden = true; } else this.amBoden = false;
    }
    this.auge += ((this.geduckt ? M.augeGeduckt : M.auge) - this.auge) * (1 - Math.exp(-dt * 9));
  }
}

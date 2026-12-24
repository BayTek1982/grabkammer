// Echte Oberflächen: Fotos (werkzeug/foto.py) und Wandbilder aus werkzeug/wandbild.py.
// Jeder Stoff bekommt Farbe, Rauheit und eine feine Oberflächenrichtung ("nWelt"), mit der licht.js das Fackellicht streifen lässt.
import * as THREE from 'three';
import { vec2, vec3, float, texture, uv, positionWorld, normalWorldGeometry, transformNormalToView, mix, smoothstep, abs, max, clamp, dot, normalize, sqrt, select } from 'three/tsl';
import { STOFFE, WANDBILDER } from './stoffe.js';
import { M } from './masse.js';

const KACHEL = { fels: 2.2, putz: 1.6, boden: 1.8, quarzit: 1.5, faser: 0.6 };   // Meter je Kachel
export async function texturenLaden() {
  const lader = new THREE.TextureLoader(), T = {};
  const hol = async (name, datei, farbe, kacheln = true) => { const t = await lader.loadAsync('texturen/' + datei + '.webp').catch(() => { throw new Error('Oberfläche fehlt: ' + datei); }); t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; if (kacheln) t.wrapS = t.wrapT = THREE.RepeatWrapping; T[name] = t; };
  await Promise.all([...Object.keys(KACHEL).flatMap(n => [hol(n + 'F', n + '-f', true), hol(n + 'N', n + '-n', false)]), hol('fleck', 'fleck', false), hol('relief', 'relief-n', false, false), ...Object.values(WANDBILDER).map(n => hol(n, 'wandbild-' + n, true, false))]);
  return T;
}

export function stoffeBauen(T, materialien) {
  const u = uv(), w = positionWorld, ng = normalWorldGeometry, an = abs(ng);
  // Richtungen der Oberflächen-Koordinaten im Raum (passend zu weltUV in bau.js)
  const istY = an.y.greaterThanEqual(an.x).and(an.y.greaterThanEqual(an.z)), istX = an.x.greaterThan(an.z);
  const Tn = select(istY, vec3(1, 0, 0), select(istX, vec3(0, 0, -1), vec3(1, 0, 0))), Bn = select(istY, vec3(0, 0, -1), vec3(0, 1, 0));
  const welt = (xy, t = Tn, b = Bn) => { const q = clamp(xy, -0.95, 0.95); return normalize(t.mul(q.x).add(b.mul(q.y)).add(ng.mul(sqrt(max(0.05, dot(q, q).oneMinus()))))); };
  const lies = (n, p) => { const a = texture(T[n + 'F'], p.div(KACHEL[n])).rgb, b = texture(T[n + 'N'], p.div(KACHEL[n])); return { f: a, n: b.xy.mul(2).sub(1), h: b.z }; };
  const fleck = p => texture(T.fleck, p), ton = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); }, grund = n => ton(STOFFE[n][0]);
  const setze = (n, farbe, nWelt, rauh = STOFFE[n][1]) => { const m = materialien[n]; m.colorNode = farbe; m.roughnessNode = float(rauh); if (nWelt) { m.normalNode = transformNormalToView(nWelt); m.userData.nWelt = nWelt; } };
  const gross = fleck(u.div(7.3).add(w.y.div(9))), klein = fleck(u.div(1.9).add(0.37));
  const staub = ton(0x9a8463), oben = smoothstep(0.55, 0.95, ng.y);

  // Foto ohne sichtbare Wiederholung: zwei Lagen (die zweite gedreht), nach Höhe verzahnt gemischt, dazu dieselbe Oberfläche klein als Feinheit
  const echt = (n, p, maske, feinheit = 3.7) => {
    const a = lies(n, p), q = vec2(p.y, p.x.negate()).mul(0.83).add(vec2(0.47, 0.13)), c = lies(n, q), cn = vec2(c.n.y.negate(), c.n.x), d = lies(n, p.mul(feinheit).add(0.21));
    const m = smoothstep(0.35, 0.65, maske.add(c.h.sub(a.h).mul(0.35))), hell = d.f.dot(vec3(0.33)).div(a.f.dot(vec3(0.33)).mul(0.5).add(0.18)).clamp(0.45, 1.5);
    return { f: mix(a.f, c.f, m).mul(mix(1, hell, 0.45)), n: mix(a.n, cn, m).add(d.n.mul(0.5)), h: mix(a.h, c.h, m) };
  };
  // Kalkstein: Wände und Decken. Risse und Bruchflächen aus dem Foto, große Wolken, Staub auf Vorsprüngen, Ruß an der Decke
  { const p = echt('fels', u, gross.y); let f = p.f.mul(gross.x.mul(0.5).add(0.75)).mul(p.h.mul(0.45).add(0.75));
    const russ = smoothstep(0.5, 0.9, ng.y.negate()).mul(smoothstep(0.36, 0.66, gross.y.mul(0.6).add(klein.x.mul(0.4)))); f = mix(f, f.mul(vec3(0.34, 0.31, 0.29)), russ.mul(0.75));
    setze('fels', f, welt(p.n.mul(1.25))); setze('stufe', mix(f.mul(0.95), staub, oben.mul(p.h.oneMinus().mul(0.7).add(0.15))), welt(p.n.mul(1.1))); }
  // Boden: festgetretener Staub mit Krusten
  { const p = echt('boden', u, gross.y, 3.1);
    setze('boden', p.f.mul(gross.x.mul(0.6).add(0.7)).mul(p.h.mul(0.5).add(0.75)), welt(p.n.mul(1.35))); setze('sand', p.f.mul(1.1), null); }
  // Bemalte Wände der Grabkammer: Bild über die ganze Wand auf echtem Putz; auf den Buckeln des Putzes ist die Farbe abgerieben
  { const g = M.grab, p = echt('putz', u, gross.y, 2.9), v = w.y.sub(g.y).div(g.hoch), dz = g.z1 - g.z0, dx = g.x1 - g.x0;
    const lage = { wandN: w.z.sub(g.z0).div(dz), wandS: w.z.sub(g.z1).div(-dz), wandW: w.x.sub(g.x0).div(dx), wandO: w.x.sub(g.x1).div(-dx) };
    const ab = smoothstep(0.60, 0.80, p.h.mul(0.6).add(klein.z.mul(0.5))).mul(0.35), nackt = ton(0xcdb68e);
    for (const [n, bild] of Object.entries(WANDBILDER)) setze(n, mix(texture(T[bild], vec2(lage[n], v)).rgb, nackt, ab).mul(p.f.mul(1.28)).mul(gross.x.mul(0.3).add(0.85)), welt(p.n.mul(1.6)));
    setze('putz', grund('putz').mul(p.f.mul(1.28)), welt(p.n.mul(1.6))); }
  // Sarkophag aus Quarzit; an den Längsseiten das Bildfeld als Relief, in den Fugen sitzt Staub
  { const k = M.sarkophag, y0 = M.grab.y + 0.14, y1 = M.grab.y + k.hoch - k.deckel - 0.1, p = echt('quarzit', u, gross.y, 2.7);
    const f = p.f.mul(gross.x.mul(0.6).add(0.7)).mul(p.h.mul(0.4).add(0.8)), n = p.n;
    setze('quarzit', mix(f, staub, oben.mul(0.4)), welt(n)); setze('deckel', mix(f.mul(1.05), staub, oben.mul(p.h.oneMinus().mul(0.8).add(0.2))), welt(n.mul(1.1)));
    const r = texture(T.relief, vec2(w.z.sub(k.z0).div(k.z1 - k.z0), w.y.sub(y0).div(y1 - y0)));
    setze('relief', mix(f.mul(r.z.mul(1.7).add(0.3)), staub, smoothstep(0.5, 0.2, r.z).mul(0.3)), welt(n.mul(0.22).add(r.xy.mul(2).sub(1).mul(2.1)), vec3(0, 0, 1), vec3(0, 1, 0))); }
  // Schutt: Brocken aus demselben Kalkstein
  { const p = lies('fels', u.mul(2.3)), grau = smoothstep(0.60, 0.66, fleck(vec2(w.x, w.z).mul(0.35)).y); setze('schutt', mix(p.f.mul(klein.x.mul(0.7).add(0.65)), vec3(p.f.y).mul(vec3(0.50, 0.49, 0.48)), grau.mul(0.8)).mul(p.h.mul(0.4).add(0.8)), welt(p.n.mul(1.2))); }
  // Holz, Körbe, Tuch: feine Fasern; oben liegt Staub
  { const p = lies('faser', u), q = lies('faser', vec2(u.y, u.x).mul(0.7));
    for (const n of ['holz', 'holzrot']) setze(n, mix(grund(n).mul(p.f.mul(1.25)).mul(klein.x.mul(0.5).add(0.75)), staub, oben.mul(0.5)), welt(p.n.mul(0.5)));
    setze('korb', mix(grund('korb').mul(p.f.mul(q.f).mul(1.5)), staub, oben.mul(0.4)), welt(p.n.mul(0.9).add(q.n.mul(0.9)))); setze('tuch', grund('tuch').mul(p.f.mul(q.f).mul(1.45)).mul(gross.y.mul(0.5).add(0.72)), welt(p.n.mul(0.4).add(q.n.mul(0.4)))); }
  // Ton, Alabaster, Gold, Bronze, Kohle: glatt, fleckig, oben staubig
  for (const [n, fl, st] of [['ton', 0.5, 0.5], ['alabaster', 0.3, 0.45], ['gold', 0.35, 0.35], ['bronze', 0.5, 0.2], ['schwarz', 0.3, 0.3], ['kohle', 0.4, 0]])
    setze(n, mix(grund(n).mul(klein.x.mul(fl).add(1 - fl / 2)).mul(gross.z.mul(fl).add(1 - fl / 2)), staub, oben.mul(st)), null);
}

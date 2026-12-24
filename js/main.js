// Bild, Licht, Ton und Steuerung. Das Fackellicht ist vorberechnet (licht.js); nur die Handfackel leuchtet wirklich.
import * as THREE from 'three';
import { vorbereiten } from './vorbereiten.js';
import { M, boden } from './masse.js';
import { Bau } from './bau.js';
import { grabBauen, fackelnBauen, uneben, GLATT, senke } from './grab.js';
import { Laeufer } from './laufen.js';
import { STOFFE, LICHTKARTE } from './stoffe.js';
import { fackelFarbe, lichtLaden, lichtAnlegen, helligkeit } from './licht.js';
import { texturenLaden, stoffeBauen } from './oberflaechen.js';
import { feuerBauen } from './feuer.js';
import { Ton } from './ton.js';
import { renderOutput, Fn, pass, mrt, output, velocity, velocityViewZ, vec2, vec3, vec4, mix, smoothstep, length, uniform, screenUV, screenSize, screenCoordinate, time, interleavedGradientNoise, convertToTexture, max, mx_noise_float, positionWorld } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

const el = id => document.getElementById(id);
const fehler = e => { console.error(e); el('meldung').textContent = 'Fehler: ' + (e.message || e); el('start').classList.remove('aus'); };
addEventListener('error', e => fehler(e.error || e)); addEventListener('unhandledrejection', e => { if (e.reason?.name !== 'SecurityError' && e.reason?.name !== 'WrongDocumentError') fehler(e.reason); });
const wahl = new URLSearchParams(location.search), schnell = wahl.has('schnell');   // Stufe "Schnell": kleineres Bild, Handfackel ohne Schatten, kein Staub

const renderer = new THREE.WebGPURenderer({ antialias: false });
const dichte = () => Math.min(devicePixelRatio, schnell ? 1 : 1.5);
renderer.setPixelRatio(dichte()); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;   // AgX hält Rot und Orange natürlich
renderer.shadowMap.enabled = !schnell; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene(); szene.background = new THREE.Color(0x04060c);   // Nachthimmel über der Treppe
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 68, innerWidth / innerHeight, 0.04, 200); kamera.rotation.order = 'YXZ';

el('meldung').textContent = 'Licht und Oberflächen werden geladen …';
const [licht, T] = await Promise.all([lichtLaden(wahl.get('licht') || 'licht'), texturenLaden()]);
const t0 = performance.now(), bau = new Bau(uneben, GLATT, senke); grabBauen(bau);
const flammen = fackelnBauen(bau, (x, z) => boden(x, z).y);
const materialien = {}; for (const [n, [farbe, rauh, metall]] of Object.entries(STOFFE)) materialien[n] = new THREE.MeshStandardNodeMaterial({ color: farbe, roughness: rauh, metalness: metall });
stoffeBauen(T, materialien); const staerken = lichtAnlegen(materialien, licht, flammen);
const grab = bau.netze(materialien, LICHTKARTE, licht.uv); szene.add(grab);
let dreiecke = 0; grab.traverse(n => { if (n.isMesh) { dreiecke += n.geometry.attributes.position.count / 3; n.castShadow = n.receiveShadow = n.name !== 'sand'; } });
const bauzeit = performance.now() - t0;
{ const n = mx_noise_float(positionWorld.mul(55).add(vec3(0, time.mul(0.25), 0))); materialien.kohle.emissiveNode = vec3(1.0, 0.22, 0.03).mul(smoothstep(-0.1, 0.8, n)).mul(2.4); }   // Glut in der Schale

// Fackeln: Das Licht steckt in der Lichtkarte (eine Lage je Fackel); die Stärke der Lage flackert, dazu Flamme, Schein, Funken und Staub
const fackeln = flammen.map((f, i) => ({ ...f, staerke: staerken[i], saat: i * 7.31 }));
szene.add(feuerBauen(fackeln, { staub: schnell ? 0 : 90 })); helligkeit.value = 1.15;
// Handfackel (L): geht mit und wirft Schatten. Für die dunkle Seitenkammer.
const hand = new THREE.PointLight(0xffa860, 9, 10, 2); hand.visible = false; hand.castShadow = !schnell; hand.shadow.mapSize.set(512, 512); hand.shadow.camera.near = 0.05; hand.shadow.camera.far = 9; hand.shadow.bias = -0.004; hand.shadow.normalBias = 0.03; szene.add(hand);
// Bild nach dem Zeichnen: Kontaktschatten in Ecken und Fugen, ruhige Kanten, Lichtschein um helles Feuer, Farbkorrektur, Randabdunklung, feines Korn
const bildregler = { belichtung: uniform(1.08), kontrast: uniform(1.34), farbe: uniform(1.14), schein: uniform(0.34), kontakt: uniform(0.85), schaerfe: uniform(0.5), glut: uniform(1) }, pipeline = new THREE.RenderPipeline(renderer);
{ const R = bildregler, grund = pass(szene, kamera, schnell ? { samples: 4 } : {}); let klarbild;
  if (schnell) klarbild = grund.getTextureNode('output');
  else {
    grund.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grund.getTexture('velocity').type = THREE.HalfFloatType;
    const tiefe = grund.getTextureNode('depth'), k = ao(tiefe, null, kamera); k.resolutionScale = 0.5; k.radius.value = 0.3; k.samples.value = 10; k.distanceExponent.value = 1.4; k.thickness.value = 0.5;
    const farbig = grund.getTextureNode('output'), hell = farbig.rgb.dot(vec3(0.2126, 0.7152, 0.0722)), schatten = mix(1, k.getTextureNode().r, R.kontakt.mul(smoothstep(2.2, 0.5, hell).mul(0.75).add(0.25)));
    klarbild = convertToTexture(traa(convertToTexture(vec4(farbig.rgb.mul(schatten), 1)), tiefe, grund.getTextureNode('velocity'), kamera));
  }
  const glanz = bloom(klarbild, 1, 0.8, 0.9);
  pipeline.outputColorTransform = false;   // Umrechnung für den Bildschirm geschieht unten selbst, damit danach noch gefärbt werden kann
  pipeline.outputNode = Fn(() => {
    const o = screenUV, m = o.sub(0.5), px = vec2(1).div(screenSize), mitte = klarbild.sample(o).rgb;
    const rund = klarbild.sample(o.add(vec2(px.x, 0))).rgb.add(klarbild.sample(o.sub(vec2(px.x, 0))).rgb).add(klarbild.sample(o.add(vec2(0, px.y))).rgb).add(klarbild.sample(o.sub(vec2(0, px.y))).rgb).mul(0.25);
    let f = max(mitte.add(mitte.sub(rund).clamp(-0.2, 0.2).mul(schnell ? 0 : R.schaerfe)), 0).add(glanz.sample(o).rgb.mul(R.schein)).mul(R.belichtung);
    const h = max(f.dot(vec3(0.2126, 0.7152, 0.0722)), 1e-4); f = f.mul(h.div(0.18).pow(R.kontrast.sub(1)));   // Kontrast nur über die Helligkeit, sonst werden Schatten rot
    const l = f.dot(vec3(0.2126, 0.7152, 0.0722)); f = max(mix(vec3(l), f, R.farbe), 0);
    const rand = mix(0.55, 1, smoothstep(0.85, 0.3, length(m.mul(vec2(1.1, 1)))));
    const c = renderOutput(vec4(f.mul(rand).mul(interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.035).add(1)), 1), THREE.AgXToneMapping, THREE.SRGBColorSpace).rgb.toVar();
    // Feuerlicht bleibt auch in hellen Stellen orange (AgX bleicht dort aus); Mondlicht ist kühl und bleibt unberührt
    const warm = c.r.sub(c.b).div(max(c.r, 0.02)).mul(2.5).clamp(0, 1).mul(R.glut), oben = smoothstep(0.45, 0.95, c.r);
    return vec4(c.mul(mix(vec3(1), mix(vec3(1, 0.82, 0.60), vec3(1, 0.90, 0.74), oben), warm)), 1);
  })(); }
const flackern = (t, s) => 0.86 + 0.09 * Math.sin(t * 9.1 + s) + 0.06 * Math.sin(t * 23.7 + s * 2.3) + 0.05 * Math.sin(t * 4.3 + s * 5.1);

const laeufer = new Laeufer(), tasten = new Set(), ton = new Ton(); let gesperrt = false, messwerte = false, zieht = false;
addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat) hand.visible = !hand.visible; if (e.code === 'KeyM' && !e.repeat) ton.laut(ton.stumm); if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); } if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code); });
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const spielen = an => { gesperrt = an; zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); if (!an) el('meldung').textContent = 'Pause. Klicken zum Weitergehen.'; };
const drehen = (x, y) => { laeufer.gier -= x; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - y)); };
const gefangen = () => document.pointerLockElement === renderer.domElement;
// Lässt sich die Maus nicht einfangen, geht es trotzdem los: dann mit gedrückter Maustaste umsehen, Esc = Pause
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
el('start').addEventListener('click', async e => { if (!bereit) return; if (e.target.closest('a')) return; ton.start(flammen); try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', () => { zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; drehen(e.movementX * 0.0021, e.movementY * 0.0021); });
addEventListener('resize', () => { renderer.setPixelRatio(dichte()); renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 68; kamera.updateProjectionMatrix(); });

const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0, wiegen = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)), t = jetzt / 1000; letzte = jetzt;
  if (gesperrt) laeufer.schritt(dt, { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown'), seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft'), rennen: an('ShiftLeft', 'ShiftRight'), ducken: an('KeyC'), springen: an('Space') });
  // Kamera: wiegt beim Gehen leicht mit; im Stand beruhigt sie sich weich
  const g = laeufer.weg * Math.PI / 0.72, tempo = Math.hypot(laeufer.vx, laeufer.vz); wiegen += ((tempo > 0.3 && laeufer.amBoden ? Math.min(1, tempo / 1.6) : 0) - wiegen) * (1 - Math.exp(-dt * 6));
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012 * wiegen, laeufer.y + laeufer.auge - Math.abs(Math.sin(g)) * 0.022 * wiegen, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012 * wiegen);
  kamera.rotation.set(laeufer.nick, laeufer.gier, Math.sin(g) * 0.0035 * wiegen);
  for (const f of fackeln) f.staerke.value = flackern(t, f.saat);
  if (hand.visible) { const c = Math.cos(laeufer.gier), s = Math.sin(laeufer.gier); hand.position.set(kamera.position.x + c * 0.16 - s * 0.1, kamera.position.y - 0.2 + Math.sin(g) * 0.01 * wiegen, kamera.position.z - s * 0.16 - c * 0.1); hand.intensity = 9 * flackern(t, 99); }
  ton.bild(laeufer, kamera);
  pipeline.render();
  if (++bilder && jetzt - seit > 500) {
    bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none';
    if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}  Höhe ${laeufer.y.toFixed(2)}   ${laeufer.ort}  ${laeufer.beruehrt}${schnell ? '   Stufe Schnell' : ''}`;
    el('hinweis').textContent = !gesperrt ? '' : laeufer.beruehrt === 'niedrig' ? 'Niedriger Durchgang: C halten zum Ducken' : laeufer.ort === 'Seitenkammer' && !hand.visible ? 'Hier brennt keine Fackel: L für die Handfackel' : '';
  }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), (n, von) => { el('meldung').textContent = `Das Grab wird aufgebaut … ${n} von ${von}`; });
for (let i = 0; i < 2; i++) { renderer._nodes.nodeFrame.update(); bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = 'Klicken zum Losgehen';

// Zum Prüfen in der Konsole
window.GK = { fackelFarbe, laeufer, kamera, szene, renderer, fackeln, hand, helligkeit, staerken, licht, materialien, ton, bild, M, schnell, bildregler, ohneMenue: () => el('start').classList.add('aus'),
  sicht: (x, z, gier = 0, nick = 0) => { Object.assign(laeufer, { x, z, gier, nick, y: boden(x, z).y, vx: 0, vz: 0, vy: 0 }); },
  groesse: (b, h) => { renderer.setPixelRatio(1); renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.updateProjectionMatrix(); },
  // Rechenzeit je Bild in ms: wartet nach jedem Bild, bis die Grafikkarte fertig ist
  // Von Hand gezeichnet zählt Three.js die Bilder nicht weiter und ließe Szene, Schatten und Lichtschein aus: darum hier weiterzählen
  einBild: t => { renderer._nodes.nodeFrame.update(); bild(t); },
  rechne: async (n = 40) => { const q = renderer.backend.device.queue; renderer.setAnimationLoop(null); for (let i = 0; i < 8; i++) { GK.einBild(performance.now()); await q.onSubmittedWorkDone(); } const z = []; for (let i = 0; i < n; i++) { const a = performance.now(); GK.einBild(performance.now()); await q.onSubmittedWorkDone(); z.push(performance.now() - a); } renderer.setAnimationLoop(bild); z.sort((a, b) => a - b); return { mittel: +(z.reduce((a, b) => a + b) / n).toFixed(1), median: +z[n >> 1].toFixed(1), p95: +z[Math.floor(n * 0.95)].toFixed(1) }; },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke, bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, ort: laeufer.ort, aufrufe: renderer.info.render.drawCalls }) };

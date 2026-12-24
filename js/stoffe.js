// Farben und Eigenschaften je Material: [Farbe, Rauheit, Metall]. Bild und Lichtrechnung benutzen dieselben Farben.
// Metall bleibt überall 0: Das Licht ist vorberechnet und kennt nur matte Flächen; echtes Metall bliebe schwarz.
export const STOFFE = {
  fels: [0xb9a685, 0.95, 0], boden: [0x9c8a6c, 1, 0], stufe: [0xa8977a, 0.95, 0], putz: [0xc79a45, 0.9, 0],
  wandN: [0xb08a48, 0.9, 0], wandS: [0xb08a48, 0.9, 0], wandW: [0xb08a48, 0.9, 0], wandO: [0xb08a48, 0.9, 0],
  quarzit: [0x94683c, 0.6, 0], deckel: [0x9a6a40, 0.6, 0], relief: [0x94683c, 0.6, 0],
  bronze: [0x8a6a34, 0.4, 0], holz: [0x5a3d24, 0.8, 0], kohle: [0x1a1512, 0.9, 0],
  holzrot: [0x7a3a22, 0.7, 0], gold: [0xc9973a, 0.35, 0], ton: [0xa5683f, 0.85, 0], alabaster: [0xd8c9a4, 0.5, 0], korb: [0x9c7b45, 0.95, 0], tuch: [0xcfc2a2, 0.95, 0], schutt: [0xad9a78, 0.95, 0], schwarz: [0x1c1815, 0.5, 0],
  sand: [0xb59a6e, 1, 0],
};
// Diese Flächen bekommen vorberechnetes Licht (in dieser Reihenfolge), der Rest (Sand im Freien) ein festes Grundlicht.
export const LICHTKARTE = Object.keys(STOFFE).filter(n => n !== 'sand');
export const WANDBILDER = { wandN: 'nord', wandS: 'sued', wandW: 'west', wandO: 'ost' };
// Lichtquellen: Farbe und Stärke im Spiel. Die Lichtrechnung nimmt weißes Licht, die Farbe kommt erst im Spiel dazu.
export const LICHT = { fackelFarbe: [1.0, 0.67, 0.37], fackel: 1.0, mondFarbe: [0.50, 0.62, 1.0], mond: 3.0, zumMond: [0.07, 0.44, 0.895], himmel: [0.016, 0.02, 0.032], fackelWatt: 100, fackelGroesse: 0.07, flammeUeberSchale: 0.2 };

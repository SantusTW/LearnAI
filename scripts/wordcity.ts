/**
 * Lays out the word city of one language.
 *   node scripts/wordcity.ts <glove text file> en     GloVe (public domain, PDDL licence)
 *   node scripts/wordcity.ts <german.model> de        GermanWordEmbeddings by Andreas Müller (MIT licence)
 *
 * Every word is a list of numbers learned from Wikipedia and news text: 50 in English, 300 in German.
 * t-SNE flattens them to a map that keeps similar words together, then each
 * word gets the closest free building lot.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { makeRng } from '../src/ai/rng.ts';

type Groups = Record<string, string>;
/** The same districts in every language, so that the houses keep their colours. */
const ENGLISH: Groups = {
  animals: 'cat dog puppy kitten horse cow pig sheep goat chicken duck rabbit mouse lion tiger elephant bear wolf monkey snake',
  sea: 'fish shark whale dolphin turtle ocean beach island',
  food: 'bread cheese butter milk egg rice soup cake pie chocolate sugar salt meat pasta',
  fruit: 'apple banana lemon strawberry cherry peach tomato potato onion carrot',
  weather: 'sun rain snow wind storm cloud summer winter spring autumn fog thunder',
  music: 'music song guitar piano violin drums trumpet singer concert orchestra dance',
  sport: 'football tennis basketball goal team player coach swimming hockey champion',
  travel: 'car truck bus train bicycle airplane boat ship motorcycle taxi driver road',
  family: 'mother father sister brother son daughter grandmother uncle aunt baby wife husband',
  feelings: 'happy sad angry afraid proud lonely love joy fear hope',
  body: 'head hand foot leg arm eye nose mouth ear finger knee',
  home: 'house room kitchen door window table chair bed sofa roof garden',
  school: 'school teacher student book lesson university pencil paper exam library',
  places: 'france paris germany berlin italy rome japan tokyo spain madrid',
  health: 'doctor nurse hospital patient medicine illness',
  numbers: 'one two three four five six seven',
  colours: 'red blue green yellow black white purple brown pink orange',
  clothes: 'shirt shoes dress hat coat trousers jacket socks',
  space: 'moon star planet rocket earth mars',
  money: 'money bank price market dollar shop buy sell',
  computers: 'computer internet software keyboard screen phone',
  royal: 'king queen prince princess castle crown',
};
const GERMAN: Groups = {
  animals: 'Katze Hund Welpe Kätzchen Pferd Kuh Schwein Schaf Ziege Huhn Ente Kaninchen Maus Löwe Tiger Elefant Bär Affe Schlange Jaguar',
  sea: 'Fisch Hai Wal Delfin Schildkröte Meer Strand Insel',
  food: 'Brot Käse Butter Milch Ei Reis Suppe Kuchen Torte Schokolade Zucker Salz Fleisch Nudeln',
  fruit: 'Apfel Banane Zitrone Erdbeere Kirsche Pfirsich Tomate Kartoffel Zwiebel Karotte',
  weather: 'Sonne Regen Schnee Wind Sturm Wolke Sommer Winter Frühling Herbst Nebel Donner',
  music: 'Musik Lied Gitarre Klavier Geige Schlagzeug Trompete Sänger Konzert Orchester Tanz',
  sport: 'Fußball Tennis Basketball Tor Mannschaft Spieler Trainer Schwimmen Eishockey Meister',
  travel: 'Auto Lastwagen Bus Zug Fahrrad Flugzeug Boot Schiff Motorrad Taxi Fahrer Straße Sportwagen',
  family: 'Mutter Vater Schwester Bruder Sohn Tochter Großmutter Onkel Tante Baby Ehefrau Ehemann',
  feelings: 'glücklich traurig wütend ängstlich stolz einsam Liebe Freude Angst Hoffnung',
  body: 'Kopf Hand Fuß Bein Arm Auge Nase Mund Ohr Finger Knie',
  home: 'Haus Zimmer Küche Tür Fenster Tisch Stuhl Bett Sofa Dach Garten',
  school: 'Schule Lehrer Schüler Buch Unterricht Universität Bleistift Papier Prüfung Bibliothek',
  places: 'Frankreich Paris Deutschland Berlin Italien Rom Japan Tokio Spanien Madrid',
  health: 'Arzt Ärztin Krankenhaus Patient Medizin Krankheit',
  numbers: 'eins zwei drei vier fünf sechs sieben',
  colours: 'rot blau grün gelb schwarz weiß lila braun rosa orange',
  clothes: 'Hemd Schuhe Kleid Hut Mantel Hose Jacke Socken',
  space: 'Mond Stern Planet Rakete Erde Mars',
  money: 'Geld Bank Preis Markt Euro Laden kaufen verkaufen',
  computers: 'Computer Internet Software Tastatur Bildschirm Handy',
  royal: 'König Königin Prinz Prinzessin Schloss Krone',
};
const CITIES = {
  /** `lost` is taken out of the city. The player finds their place. */
  en: { groups: ENGLISH, lost: ['puppy', 'violin', 'strawberry', 'queen'], show: ['apple', 'orange', 'star', 'mouse'] },
  de: { groups: GERMAN, lost: ['Welpe', 'Geige', 'Königin'], show: ['Jaguar', 'Bank', 'Maus', 'Arzt', 'Tor'] },
};
const lang = (process.argv[3] ?? 'en') as keyof typeof CITIES;
const { groups: GROUPS, lost: LOST, show: SHOW } = CITIES[lang];
const LOTS = 17;

const words: string[] = [];
const group: number[] = [];
Object.values(GROUPS).forEach((list, g) => list.split(' ').forEach((w) => { words.push(w); group.push(g); }));
const N = words.length;
if (new Set(words).size !== N) throw new Error('duplicate word');

const table = new Map<string, number[]>();
/** The German word data writes ae, oe, ue and ss. */
const inData = (w: string) => (lang === 'de' ? w.replace(/[äöüßÄÖÜ]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' })[c]!) : w);
const wanted = new Map(words.map((w) => [inData(w), w]));
if (process.argv[2]!.endsWith('.model')) {
  // The binary format of word2vec: a word, a space, and its numbers as bytes.
  const data = readFileSync(process.argv[2]!);
  let at = data.indexOf(10) + 1;
  const [count, numbers] = data.toString('utf8', 0, at).trim().split(' ').map(Number) as [number, number];
  for (let i = 0; i < count; i++) {
    const end = data.indexOf(32, at);
    const w = wanted.get(data.toString('utf8', at, end).trim());
    at = end + 1;
    if (w && !table.has(w)) table.set(w, Array.from({ length: numbers }, (_, k) => data.readFloatLE(at + k * 4)));
    at += numbers * 4;
  }
} else for (const line of readFileSync(process.argv[2]!, 'utf8').split('\n')) {
  const cut = line.indexOf(' ');
  const w = wanted.get(line.slice(0, cut));
  if (w) table.set(w, line.slice(cut + 1).trim().split(' ').map(Number));
}
const missing = words.filter((w) => !table.has(w));
if (missing.length) throw new Error('not in word data: ' + missing.join(', '));
const vec = words.map((w) => {
  const v = table.get(w)!;
  const len = Math.hypot(...v);
  return v.map((x) => x / len);
});
const sim = vec.map((a) => vec.map((b) => a.reduce((s, x, i) => s + x * b[i]!, 0)));

// --- t-SNE ---------------------------------------------------------------
function tsne(seed: number): { y: number[][]; cost: number } {
  const perplexity = 9;
  const P = Array.from({ length: N }, () => new Float64Array(N));
  for (let i = 0; i < N; i++) {
    let lo = 0, hi = Infinity, beta = 10;
    for (let t = 0; t < 60; t++) {
      let sum = 0, h = 0;
      for (let j = 0; j < N; j++) if (j !== i) {
        const d = 2 - 2 * sim[i]![j]!;
        const e = Math.exp(-d * beta);
        P[i]![j] = e; sum += e; h += e * d;
      }
      const entropy = Math.log(sum) + (beta * h) / sum;
      for (let j = 0; j < N; j++) P[i]![j]! /= sum;
      if (Math.abs(entropy - Math.log(perplexity)) < 1e-5) break;
      if (entropy > Math.log(perplexity)) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; }
      else { hi = beta; beta = (beta + lo) / 2; }
    }
  }
  const Q = P.map((row, i) => row.map((p, j) => Math.max((p + P[j]![i]!) / (2 * N), 1e-12)));
  const rng = makeRng(seed);
  const y = Array.from({ length: N }, () => [(rng() - 0.5) * 1e-2, (rng() - 0.5) * 1e-2]);
  const vel = y.map(() => [0, 0]);
  let cost = 0;
  for (let it = 0; it < 900; it++) {
    const boost = it < 150 ? 6 : 1;
    const num = y.map((a) => Float64Array.from(y, (b) => 1 / (1 + (a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2)));
    let z = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) z += num[i]![j]!;
    cost = 0;
    const grad = y.map((a, i) => {
      let gx = 0, gy = 0;
      for (let j = 0; j < N; j++) if (j !== i) {
        const q = Math.max(num[i]![j]! / z, 1e-12);
        cost += Q[i]![j]! * Math.log(Q[i]![j]! / q);
        const f = 4 * (boost * Q[i]![j]! - q) * num[i]![j]!;
        gx += f * (a[0]! - y[j]![0]!); gy += f * (a[1]! - y[j]![1]!);
      }
      return [gx, gy];
    });
    const mom = it < 150 ? 0.5 : 0.8;
    y.forEach((p, i) => { for (const k of [0, 1]) { vel[i]![k] = mom * vel[i]![k]! - 25 * grad[i]![k]!; p[k]! += vel[i]![k]!; } });
  }
  return { y, cost };
}
const best = [1, 2, 3, 4].map(tsne).sort((a, b) => a.cost - b.cost)[0]!;

// --- give every word its own lot (cheapest total move, Hungarian method) ---
const rank = (k: 0 | 1) => {
  const v = best.y.map((p) => p[k]!);
  const lo = Math.min(...v), hi = Math.max(...v);
  return v.map((x) => ((x - lo) / (hi - lo)) * (LOTS - 1));
};
const px = rank(0), pz = rank(1);
const M = LOTS * LOTS;
const cost = (i: number, c: number) => (px[i]! - (c % LOTS)) ** 2 + (pz[i]! - Math.floor(c / LOTS)) ** 2;
const u = new Float64Array(N + 1), v = new Float64Array(M + 1), match = new Int32Array(M + 1), way = new Int32Array(M + 1);
for (let i = 1; i <= N; i++) {
  match[0] = i;
  let j0 = 0;
  const minv = new Float64Array(M + 1).fill(Infinity), used = new Uint8Array(M + 1);
  do {
    used[j0] = 1;
    const i0 = match[j0]!;
    let delta = Infinity, j1 = 0;
    for (let j = 1; j <= M; j++) if (!used[j]) {
      const cur = cost(i0 - 1, j - 1) - u[i0]! - v[j]!;
      if (cur < minv[j]!) { minv[j] = cur; way[j] = j0; }
      if (minv[j]! < delta) { delta = minv[j]!; j1 = j; }
    }
    for (let j = 0; j <= M; j++) if (used[j]) { u[match[j]!]! += delta; v[j]! -= delta; } else minv[j]! -= delta;
    j0 = j1;
  } while (match[j0] !== 0);
  do { const j1 = way[j0]!; match[j0] = match[j1]!; j0 = j1; } while (j0);
}
const lot = new Int32Array(N);
for (let j = 1; j <= M; j++) if (match[j]) lot[match[j]! - 1] = j - 1;

const out = words.map((w, i) => ({
  w, g: group[i]!, x: lot[i]! % LOTS, z: Math.floor(lot[i]! / LOTS),
  near: sim[i]!.map((s, j) => [s, j] as const).filter(([, j]) => j !== i).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, j]) => words[j]!),
}));
const lost = LOST.map((w) => {
  const i = words.indexOf(w);
  return { w, like: Object.fromEntries(words.map((o, j) => [o, Math.round(sim[i]![j]! * 100)] as const).filter(([o]) => o !== w)) };
});
writeFileSync(new URL(`../src/text/${lang}/wordcity.json`, import.meta.url), JSON.stringify({ lots: LOTS, groups: Object.keys(GROUPS), words: out, lost }));

// --- report ---------------------------------------------------------------
const at = new Map(out.map((o) => [`${o.x},${o.z}`, o]));
for (let z = 0; z < LOTS; z++) console.log(Array.from({ length: LOTS }, (_, x) => (at.get(`${x},${z}`)?.w ?? '.').slice(0, 7).padEnd(8)).join(''));
const dist = (a: string, b: string) => { const p = out.find((o) => o.w === a)!, q = out.find((o) => o.w === b)!; return Math.hypot(p.x - q.x, p.z - q.z); };
const near = out.flatMap((o) => o.near.slice(0, 3).map((n) => dist(o.w, n)));
console.log('words', N, '| average distance to 3 closest words, in lots:', (near.reduce((a, b) => a + b) / near.length).toFixed(2), '| to any word:', (out.flatMap((a) => out.map((b) => dist(a.w, b.w))).reduce((a, b) => a + b) / N / N).toFixed(2));
for (const w of [...LOST, ...SHOW]) { const o = out.find((q) => q.w === w)!; console.log(w.padEnd(11), o.near.map((n) => `${n} (${dist(w, n).toFixed(1)})`).join(', ')); }

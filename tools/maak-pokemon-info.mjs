// Maakt data/pokemon-info.json (types, stats, aanvallen, evoluties) uit PokeAPI. Optioneel: map met al opgehaalde csv-bestanden als argument.
import { readFileSync, writeFileSync } from 'node:fs';
const MAX = 1025, map = process.argv[2], BRON = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
const csv = async (n) => { let t; if (map) t = readFileSync(`${map}/${n}.csv`, 'utf8'); else { const r = await fetch(`${BRON}${n}.csv`); if (!r.ok) throw new Error(n); t = await r.text(); } return t.trim().split(/\r?\n/).slice(1).map((l) => (l.includes('"') ? [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]) : l.split(','))); };
const [pokemon, soorten, namen, stats, typen, typeNamen, moves, moveNamen, leert, versies] = await Promise.all(['pokemon', 'pokemon_species', 'pokemon_species_names', 'pokemon_stats', 'pokemon_types', 'type_names', 'moves', 'move_names', 'pokemon_moves', 'version_groups'].map(csv));
const TAAL = { 5: 'fr', 9: 'en' };
const NL = ['Normaal', 'Vechten', 'Vliegen', 'Gif', 'Grond', 'Steen', 'Insect', 'Spook', 'Staal', 'Vuur', 'Water', 'Gras', 'Elektrisch', 'Psychisch', 'IJs', 'Draak', 'Duister', 'Fee'];
const KLEUR = ['#6d6d4e', '#b32a24', '#5f58b8', '#8a3390', '#8a6a1c', '#7d6a24', '#64700f', '#5d4785', '#54546f', '#b84a0c', '#2c5fc4', '#3a7a25', '#8a6a00', '#c22a5c', '#27727a', '#5226c9', '#52413a', '#a8447a'];
const types = {}; NL.forEach((nl, i) => { types[i + 1] = { nl, kleur: KLEUR[i] }; });
for (const [id, l, n] of typeNamen) if (TAAL[l] && types[id]) types[id][TAAL[l]] = n;
const M = {}; for (const m of moves) M[m[0]] = { type: +m[3], kracht: +m[4] || 0 };
for (const [id, l, n] of moveNamen) if (TAAL[l] && M[id]) M[id][TAAL[l]] = n;
const P = []; for (const p of pokemon) if (p[0] <= MAX) P[p[0]] = { h: +p[3], w: +p[4], t: [], s: [], g: {}, v: 0, leert: {} };
for (const s of soorten) if (s[0] <= MAX) P[s[0]].v = +s[3] || 0;
for (const [id, l, , genus] of namen) if (TAAL[l] && id <= MAX) P[id].g[TAAL[l]] = genus;
for (const [id, s, w] of stats) if (id <= MAX && s <= 6) P[id].s[s - 1] = +w;
for (const [id, t] of typen) if (id <= MAX) P[id].t.push(+t);
const volgorde = Object.fromEntries(versies.map((v) => [v[0], +v[3]]));
for (const [id, vg, mv, hoe, lvl] of leert) if (id <= MAX && hoe === '1' && M[mv]?.fr && M[mv].en) ((P[id].leert[vg] ??= new Map()).set(mv, +lvl));
const gebruikt = {};
const info = P.slice(1).map((p, i) => {
  // Nieuwste spel met genoeg aanvallen; dan een zwakke, de sterkste van het eigen type en twee sterke van andere types
  const spellen = Object.entries(p.leert).sort((a, b) => volgorde[b[0]] - volgorde[a[0]]).map(([, m]) => [...m.keys()]);
  const pijn = (l) => l.filter((m) => M[m].kracht);
  const lijst = spellen.find((l) => pijn(l).length >= 4) ?? [...new Set(spellen.flat())];
  const op = pijn(lijst).sort((a, b) => M[a].kracht - M[b].kracht), kies = new Set();
  const neem = (m) => { if (m && kies.size < 4) kies.add(m); };
  neem(op.find((m) => p.t.includes(M[m].type)) ?? op[0]);
  neem(op.findLast((m) => p.t.includes(M[m].type)));
  for (const m of [...op].reverse()) if (![...kies].some((k) => M[k].type === M[m].type)) neem(m);
  for (const m of [...[...op].reverse(), ...lijst]) neem(m);
  if (!kies.size || p.s.length !== 6 || !p.t.length || !p.g.fr || !p.g.en) console.log('onvolledig:', i + 1, kies.size, p.s.length, p.t.length, p.g);
  const a = [...kies].sort((x, y) => M[x].kracht - M[y].kracht).map(Number);
  for (const m of a) gebruikt[m] = [M[m].fr, M[m].en, M[m].type, M[m].kracht];
  return [p.h, p.w, p.t, p.s, p.v, a, p.g.fr ?? '', p.g.en ?? ''];
});
writeFileSync('data/pokemon-info.json', JSON.stringify({ types, moves: gebruikt, pokemon: info }));
for (const n of [1, 6, 25, 129, 132, 150, 1025]) console.log(n, JSON.stringify(info[n - 1]), info[n - 1][5].map((m) => gebruikt[m].join('/')).join(', '));

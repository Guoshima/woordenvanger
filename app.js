import { maakNoten, LEEG_NOTEN } from './noten.js';
// Woordenvanger. Instellingen om mee te spelen:
const PER_BONUS = 5;        // zoveel juiste antwoorden voor een bonusronde
const DREMPEL = 0.5;        // deel van een groep dat je moet hebben om een nieuwe te kiezen
const PUNTEN = { kiezen: 10, typen: 20, bouw: 30, noot: 10, zetNoot: 20, pianoNoot: 20, bonus: 25 };
const TERUG = 0.25;         // deel van de gekende woorden dat omgekeerd gevraagd wordt (de helft daarvan als luistervraag)
const PRIJS_SPECIAAL = 200;  // shiny Pokémon of betoverd voorwerp
const BOUW = 0.2;           // deel van de vragen waarbij hij de voorbeeldzin moet bouwen
const PRIJS = { hint: 50, kans: 100 }; // hulp bij de bonus
const KLAAR = 0.85;         // kent hij dit deel, dan stelt de app de volgende module voor
const TOETS_MAX = 20;       // zoveel vragen hoogstens in een toets
// Achtergronden (poke, mc) en kaartstijlen uit de winkel; css = achtergrond, licht = witte tekst erop
const MC_BLOK = (b) => `linear-gradient(#0009, #0009), url('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/${b}.png') 0 0 / 64px`;
const WINKEL = [
  { id: 'strand', soort: 'poke', naam: 'Strand', prijs: 500, css: 'linear-gradient(#a5dcf5 0 50%, #5dbce0 50% 62%, #f3dfa2 62%)' },
  { id: 'bos', soort: 'poke', naam: 'Bos', prijs: 500, css: 'radial-gradient(circle at 50% 120%, #7cc47a 0 45%, transparent 45%), linear-gradient(#d5f0d2, #a4dba0)' },
  { id: 'nacht', soort: 'poke', naam: 'Sterrennacht', prijs: 750, licht: true, css: 'radial-gradient(circle at 20% 30%, #fff 0 2px, transparent 3px) 0 0 / 90px 90px, radial-gradient(circle at 70% 70%, #ffe9a8 0 1px, transparent 2px) 0 0 / 60px 70px, linear-gradient(#141b3f, #2c2f6b)' },
  { id: 'diep', soort: 'mc', naam: 'Diepe grot', prijs: 500, css: MC_BLOK('deepslate') },
  { id: 'nether', soort: 'mc', naam: 'Nether', prijs: 500, css: MC_BLOK('netherrack') },
  { id: 'end', soort: 'mc', naam: 'The End', prijs: 750, css: MC_BLOK('end_stone') },
  { id: 'ijs', soort: 'kaart', naam: 'IJskaart', prijs: 400, css: 'linear-gradient(135deg, #f4fcff, #c9ecfa) padding-box, linear-gradient(135deg, #7fd1f0, #2f7fb5) border-box' },
  { id: 'vuur', soort: 'kaart', naam: 'Vuurkaart', prijs: 400, css: 'linear-gradient(135deg, #fffaf0, #ffe0b8) padding-box, linear-gradient(135deg, #ffb52e, #d93a1a) border-box' },
  { id: 'goud', soort: 'kaart', naam: 'Gouden kaart', prijs: 800, css: 'linear-gradient(135deg, #fffbe6, #ffe88f 50%, #fffbe6) padding-box, linear-gradient(135deg, #ffd84a, #9c7300) border-box' },
  { id: 'regenboog', soort: 'kaart', naam: 'Regenboogkaart', prijs: 1000, css: 'linear-gradient(#fff, #fff) padding-box, linear-gradient(135deg, #e3283f, #ff9f1c, #ffe14a, #35a853, #2f8fe0, #8b4bd8) border-box' },
];
const MIN = 60e3, DAG = 864e5;
const WACHT = [0, 20e3, 3 * MIN, 1 * DAG, 3 * DAG, 7 * DAG, 16 * DAG]; // rusttijd per vakje
const SLEUTEL = 'woordenvanger';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const willekeurig = (a) => a[Math.floor(Math.random() * a.length)];
const schud = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const haal = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };

/* ---------- Bewaren ---------- */
const LEEG = () => ({ v: 1, wereld: null, taal: 'fr', lijst: {}, punten: 0, totaal: 0, reeks: 0, kaarten: {}, typen: true, betaaldeKans: false, aan: {}, geluid: true, stil: false, dagen: {}, gram: {}, toets: {}, noten: LEEG_NOTEN(), winkel: { heb: [], aan: {} },
  poke: { open: ['gen1'], van: {}, maat: null }, mc: { open: ['hout'], van: {}, maat: null } });
const geldig = (o) => o && o.v === 1 && ['poke', 'mc'].every((w) => Array.isArray(o[w]?.open) && o[w].van && typeof o[w].van === 'object') && o.kaarten && typeof o.kaarten === 'object' && Number.isFinite(o.punten);
let S = LEEG();
try { const o = JSON.parse(localStorage.getItem(SLEUTEL)); if (geldig(o)) S = { ...S, ...o }; } catch { /* eerste keer */ }
const bewaar = () => localStorage.setItem(SLEUTEL, JSON.stringify(S));

/* ---------- Gegevens ---------- */
const [talen, poke, mc] = await Promise.all(['data/talen.json', 'data/pokemon.json', 'data/minecraft.json'].map(haal));
const T = () => talen.find((t) => t.id === S.taal) ?? talen[0];
const woorden = {};
const laadTaal = async (t) => { woorden[t] ??= klaarzetten(await haal(`data/${t}.json`)); };
// Een lijst mag verwijzen naar een kaart uit een andere lijst (alleen de tekst), en hoort bij een deel (module of doel)
function klaarzetten(d) {
  const kaart = new Map(d.lijsten.flatMap((l) => l.kaarten).filter((k) => typeof k !== 'string').map((k) => [k.t, k]));
  for (const l of d.lijsten) {
    l.kaarten = l.kaarten.map((k) => (typeof k === 'string' ? kaart.get(k) : k)).filter(Boolean);
    l.kort = l.naam; const deel = d.delen?.find((x) => x.id === l.deel); if (deel) l.naam = `${deel.naam}: ${l.kort}`;
  }
  return d;
}
const delen = () => woorden[S.taal].delen ?? [];
// S.aan bewaart alleen wat de ouder zelf aan- of uitzet
const isAan = (l) => S.aan[S.taal]?.[l.id] ?? (!l.deel || !!delen().find((x) => x.id === l.deel)?.aan);
const lijstenVan = (deel) => woorden[S.taal].lijsten.filter((l) => l.deel === deel);
const actief = () => woorden[S.taal].lijsten.filter(isAan);
const uniek = (ks) => [...new Map(ks.map((k) => [k.t, k])).values()]; // zelfde woord in een module en een doel telt één keer
const basis = () => uniek(actief().flatMap((l) => l.kaarten));
const gekozen = () => { const x = S.lijst[S.taal]; return actief().some((l) => l.id === x || `deel:${l.deel}` === x) ? x : 'alles'; };
const lijstKeuze = (nu, metDeel) => { const ls = actief(), optie = (l) => `<option value="${esc(l.id)}" ${l.id === nu ? 'selected' : ''}>${esc(l.naam)}</option>`; return ls.filter((l) => !l.deel).map(optie).join('') + delen().map((d) => { const x = ls.filter((l) => l.deel === d.id); return x.length ? `<optgroup label="${esc(d.groep)}, ${esc(d.naam.replace(/^6de, /, ''))}">${metDeel ? `<option value="deel:${d.id}" ${`deel:${d.id}` === nu ? 'selected' : ''}>${esc(d.naam)}: alles</option>` : ''}${x.map(optie).join('')}</optgroup>` : ''; }).join(''); };
// Het eerste deel na het laatste dat (deels) aan staat, in dezelfde reeks; zijn de modules op, dan de doelen
function volgendDeel() {
  const ds = delen(), vol = (d) => lijstenVan(d.id).some(isAan), reeks = (doel) => ds.filter((d) => d.id.startsWith('d-') === doel);
  for (const r of [reeks(false), reeks(true)]) { const i = r.findLastIndex(vol); if (i >= 0 && r[i + 1]) return r[i + 1]; }
  return reeks(true).some(vol) ? null : reeks(true)[0] ?? null;
}
const klaarVoorMeer = () => { const ks = basis(), n = ks.filter((k) => vak(k) >= 3).length, deel = volgendDeel(); return deel && n >= ks.length * KLAAR ? { deel, n, tot: ks.length } : null; };
S.taal = T().id;
await laadTaal(S.taal);

const POKE_IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const MC_IMG = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/';
const recepten = Object.fromEntries(mc.groepen.flatMap((g) => g.recepten.map((r) => [r.id, r])));

const WERELD = {
  poke: {
    album: 'Pokédex', bonus: 'Een wilde Pokémon!', speciaal: 'Shiny', groepNaam: 'generatie', stuks: 'Pokémon', gevangen: 'gevangen',
    groepen: poke.groepen,
    ids: (g) => Array.from({ length: g.tot - g.van + 1 }, (_, i) => String(g.van + i)),
    naam: (id, t = 'en') => poke.namen[id - 1][t] ?? poke.namen[id - 1].en,
    bekend: 'en',
    img: (id, groot, sp) => POKE_IMG + (groot ? 'other/official-artwork/' : '') + (sp ? 'shiny/' : '') + id + '.png',
  },
  mc: {
    album: 'Recepten', bonus: 'Tijd om te craften!', speciaal: 'Betoverd', groepNaam: 'receptenboek', stuks: 'recepten', gevangen: 'ontdekt',
    groepen: mc.groepen,
    ids: (g) => g.recepten.map((r) => r.id),
    naam: (id, t = 'nl') => mc.items[id][t] ?? mc.items[id].en,
    bekend: 'nl',
    img: (id) => { const x = mc.items[id].tex; return x.startsWith('eigen/') ? `img/${x.slice(6)}.svg` : MC_IMG + x + '.png'; },
  },
};
const W = () => WERELD[S.wereld];
const V = () => S[S.wereld];
// van[id]: 1 = gewoon, 2 = shiny of betoverd, 3 = heeft de shiny, maar toont de gewone
const plaat = (id, { groot = false, sp = V().van[id] === 2, cls = '', alt = '' } = {}) =>
  `<span class="plaat ${cls} ${sp && S.wereld === 'mc' ? 'glans' : ''}"${sp && S.wereld === 'mc' ? ` style="--m:url('${W().img(id)}')"` : ''}><img crossorigin="anonymous" loading="${groot ? 'eager' : 'lazy'}" src="${W().img(id, groot, sp)}" alt="${esc(alt)}"></span>`;
const stand = (g) => { const ids = W().ids(g); return { heb: ids.filter((i) => V().van[i]).length, op: ids.length }; };
const openGroepen = () => W().groepen.filter((g) => V().open.includes(g.id));
const magKiezen = () => openGroepen().length < W().groepen.length && openGroepen().every((g) => { const s = stand(g); return s.heb >= Math.ceil(s.op * DREMPEL); });

/* ---------- Kaarten ---------- */
const sl = (t) => `${S.taal}:${t}`;
const vak = (k) => S.kaarten[sl(k.t)]?.b ?? 0;
// "tu as" → "as", "j'ai" → "ai"
const werkwoord = (t) => t.replace(/^(?:[^\s']+'|\S+\s)/, '');
// Bij een regel (le, mon, du …) is net het eerste stuk het antwoord: "de la confiture" → "de la"
const eerste = (t) => t.match(/^(?:de l'|de la |à l'|à la |[^\s']+'|\S+ )/)[0].trim();
const hoofdletter = (s) => s && s[0].toUpperCase() + s.slice(1);
function vormen(k) {
  const regel = k.soort === 'regel', vorm = regel ? eerste : werkwoord;
  const uit = (k.vervoeging ?? []).map(([t, nl, gat = '', zinNl = '']) => ({ t, nl, van: k.t, kleur: regel ? '' : 'w', regel, gat, vorm: vorm(t), zin: hoofdletter(gat.replace('___', vorm(t))), zinNl, tip: `van ${k.t}` }));
  if (k.meervoud) uit.push({ t: k.meervoud[0], nl: k.meervoud[1], van: k.t, kleur: '', zin: '', zinNl: '', tip: `meervoud van ${k.t}` });
  if (k.soort === 'adjectief' && k.v !== k.t) uit.push({ t: k.v, nl: `${k.nl} (${k.ding ? 'vrouwelijk' : 'voor een meisje'})`, van: k.t, kleur: 'v', zin: k.zin, zinNl: k.zinNl, tip: `vrouwelijk van ${k.t}` });
  return uit;
}
function alleKaarten(lijst) {
  const uit = [], gehad = new Set();
  for (const l of actief()) {
    if (lijst && lijst !== 'alles' && l.id !== lijst && `deel:${l.deel}` !== lijst) continue;
    for (const k of l.kaarten) {
      if (gehad.has(k.t)) continue; gehad.add(k.t);
      uit.push({ ...k, lijst: l.id, kleur: k.soort === 'werkwoord' ? 'w' : k.g ?? '' });
      // Vervoegingen en vrouwelijke vormen komen pas als het basiswoord goed gaat.
      if (vak(k) < 3 && !(k.direct && vak(k))) continue;
      uit.push(...vormen(k).map((x) => ({ ...x, lijst: l.id })));
    }
  }
  return uit;
}
let laatste = [];
function volgendeKaart() {
  let pool = alleKaarten(gekozen());
  const vers = pool.filter((k) => !laatste.includes(k.t)); if (vers.length) pool = vers;
  const nu = Date.now(), st = (k) => S.kaarten[sl(k.t)];
  const nieuw = pool.filter((k) => !st(k)), klaar = pool.filter((k) => st(k)?.d <= nu).sort((a, b) => st(a).d - st(b).d);
  const inLeer = pool.filter((k) => st(k) && st(k).b < 2).length;
  let k;
  if (klaar.length && (!nieuw.length || inLeer >= 4 || Math.random() < 0.7)) k = willekeurig(klaar.slice(0, 4));
  else if (nieuw.length && inLeer < 6) k = nieuw[0];
  else { const r = pool.filter(st).sort((a, b) => st(a).b - st(b).b); k = willekeurig(r.slice(0, 6)); }
  laatste = [...laatste, k.t].slice(-3);
  return k;
}
// Na een fout blijft een woord "moeilijk" (m) tot het twee keer juist was; f telt alle fouten.
const moeilijk = () => alleKaarten('alles').filter((k) => S.kaarten[sl(k.t)]?.m > 0);
function moeilijkeKaart() {
  const vorige = laatste.slice(-2), vers = (k) => !vorige.includes(k.t), lastig = moeilijk();
  // Blijven er maar een paar over, dan komen er gekende woorden tussen
  const pool = [lastig.filter(vers), alleKaarten('alles').filter((k) => vak(k) && vers(k)), lastig].find((p) => p.length);
  const k = willekeurig(pool);
  laatste = [...laatste, k.t].slice(-3);
  return k;
}
const dagSleutel = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function telDag(goed) {
  const dagen = (S.dagen[S.taal] ??= {}), d = (dagen[dagSleutel()] ??= [0, 0]);
  d[0] += goed ? 1 : 0; d[1]++;
  for (const oud of Object.keys(dagen).sort().slice(0, -60)) delete dagen[oud];
}
function onthoud(s, soort, goed) {
  telDag(goed);
  if (soort === 'lidwoord') S.gram[S.taal] = [...(S.gram[S.taal] ?? []), goed ? 1 : 0].slice(-20);
  if (goed) { if (s.m) s.m--; } else { s.m = 2; s.f = (s.f ?? 0) + 1; }
}
const norm = (s) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?,…]+/g, ' ').replace(/\s+/g, ' ').trim();
const kaal = (s) => norm(s).replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const zonderLid = (s) => { const l = T().lidwoorden.find((x) => s.startsWith(x)); return l ? s.slice(l.length) : s; };
// "habiter (à)" → ook "habiter" en "habiter à"; "voici / voilà" → elk apart of samen
const varianten = (t) => [t, ...t.split(' / ')].flatMap((x) => [x, x.replace(/\([^)]*\)/g, ''), x.replace(/[()]/g, '')]).map(norm);
function afstand(a, b) {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; }
  return r[b.length];
}
function beoordeel(tekst, k) {
  const in_ = norm(tekst), v = varianten(k.t);
  if (v.includes(in_)) return { goed: true };
  if (v.some((x) => kaal(x) === kaal(in_))) return { goed: true, tip: 'Juist! Let nog op de accentjes.' };
  if (v.some((x) => kaal(zonderLid(x)) === kaal(zonderLid(in_)))) return { bijna: T().lidwoordTip };
  if (v.some((x) => x.length > 3 && afstand(kaal(x), kaal(in_)) === 1)) return { bijna: 'Bijna! Eén letter klopt nog niet.' };
  return { goed: false };
}

// Bij een invulzin telt "as" en ook "tu as"; een andere vorm van hetzelfde werkwoord krijgt een nieuwe kans
function beoordeelVorm(tekst, k) {
  const vorm = k.regel ? eerste : werkwoord, los = beoordeel(k.vorm.endsWith("'") && !/['’]$/.test(tekst.trim()) ? `${tekst.trim()}'` : tekst, { t: k.vorm }), heel = beoordeel(tekst, k);
  if (los.goed || heel.goed) return los.goed ? los : heel;
  return alleVormen(k.van).some((t) => [t, vorm(t)].map(kaal).includes(kaal(tekst))) ? { bijna: k.regel ? 'Bijna! Kijk goed naar het woord erachter.' : `Bijna! Dat is een andere vorm van ${k.van}.` } : los;
}

/* ---------- Geluid ---------- */
const stem = () => { const alle = window.speechSynthesis?.getVoices() ?? [], t = (x) => x.lang.replace('_', '-'); return alle.find((x) => t(x) === T().stem) ?? alle.find((x) => t(x).startsWith(S.taal)); };
stem(); // Chrome laadt de stemmen pas na de eerste vraag
function zetStil(stil) {
  S.stil = stil; bewaar(); if (stil) window.speechSynthesis?.cancel();
  document.documentElement.toggleAttribute('data-stil', stil);
  const b = $('.geluid'); if (b) b.outerHTML = geluidKnop();
  if (stil && vraag?.soort === 'luister' && !vraag.klaar) { vraag.soort = 'naarNl'; $('.voor').innerHTML = voorNl(vraag.k); }
}
function spreek(tekst) {
  if (S.stil || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst.replace(/ \((meervoud|verleden tijd|toekomst)\)/, '').replace(/[()]/g, '').replace(/ \/ /g, ', '));
  u.lang = T().stem; u.rate = 0.85;
  const st = stem(); if (st) u.voice = st;
  speechSynthesis.speak(u);
}
let ac;
function piep(noten) {
  if (S.stil || !S.geluid) return;
  try {
    ac ??= new AudioContext();
    noten.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09; o.type = S.wereld === 'mc' ? 'triangle' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.17); });
  } catch { /* zonder geluid verder */ }
}
const GOED = [660, 880], FOUT = [220, 180], FEEST = [523, 659, 784, 1047];

/* ---------- Schermen ---------- */
const app = $('#app'), venster = $('#venster');
const niveau = () => Math.floor(Math.sqrt(S.totaal / 60)) + 1;
const verdien = (n) => { S.punten += n; S.totaal += n; };
const teller = () => `<div class="teller" role="img" aria-label="${Math.min(S.reeks, PER_BONUS)} van ${PER_BONUS} tot de bonus">${Array.from({ length: PER_BONUS }, (_, i) => `<i class="${i < S.reeks ? 'vol' : ''}"></i>`).join('')}</div>`;
const balk = (heb, op) => `<div class="balk"><b style="width:${(100 * heb) / op}%"></b></div>`;
const toonPunten = () => { $('.stand').innerHTML = `<b>Niveau ${niveau()}</b><span>${S.punten} punten</span>`; };
const geluidKnop = () => `<button class="geluid" data-doe="stil" aria-pressed="${S.stil}" aria-label="Stille modus"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="${S.stil ? 'M15.5 9.5l5 5m0-5l-5 5' : 'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`;
const kop = () => `<header><div class="lens" aria-hidden="true"></div><a class="stand" href="#winkel" aria-label="Niveau ${niveau()}, ${S.punten} punten. Naar de puntenwinkel"><b>Niveau ${niveau()}</b><span>${S.punten} punten</span></a>
  ${geluidKnop()}<button class="wissel" data-doe="wissel">${S.wereld === 'poke' ? 'Naar Minecraft' : 'Naar Pokémon'}</button></header>`;
const nav = (nu) => `<nav>${[['', 'Spelen'], ['album', W().album], ['woorden', 'Woorden']].map(([h, n]) => `<a href="#${h}" ${nu === h ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
const gekozenStijl = (soort) => WINKEL.find((x) => x.soort === soort && x.id === S.winkel.aan[soort] && S.winkel.heb.includes(x.id));
function toon(html, nu) {
  const stijl = document.documentElement.style, achter = gekozenStijl(S.wereld), kaart = gekozenStijl('kaart');
  for (const [v, w] of [['--achter', achter?.css], ['--op-bg', achter?.licht ? '#fff' : ''], ['--kaart', kaart?.css]]) w ? stijl.setProperty(v, w) : stijl.removeProperty(v);
  document.documentElement.toggleAttribute('data-achter', !!achter); document.documentElement.toggleAttribute('data-kaart', !!kaart);
  document.documentElement.dataset.wereld = S.wereld ?? 'start';
  $('meta[name=theme-color]').content = { poke: '#c8102e', mc: '#2e2119' }[S.wereld] ?? '#1d2433';
  app.innerHTML = nu === undefined ? html : kop() + `<main>${html}</main>` + nav(nu);
  ($('main') ?? app).scrollTop = 0;
}

function kiesWereld() {
  toon(`<main class="start"><h1>Woordenvanger</h1><p>In welke wereld wil je starten? Je kan altijd wisselen.</p>
    <button class="poort p" data-wereld="poke"><img crossorigin="anonymous" src="${WERELD.poke.img(25, true)}" alt=""><span>Pokémon</span><small>Vang ze met nieuwe woorden</small></button>
    <button class="poort m" data-wereld="mc"><img crossorigin="anonymous" src="${WERELD.mc.img('diamond_pickaxe')}" alt=""><span>Minecraft</span><small>Ontdek recepten met nieuwe woorden</small></button></main>`);
}

const foutKnop = () => { const n = moeilijk().length; return n ? `<a class="knop" href="#fouten">Oefen ${n === 1 ? '1 moeilijk woord' : `${n} moeilijke woorden`}</a>` : ''; };
function thuis() {
  const maat = V().maat, meer = klaarVoorMeer();
  const g = openGroepen().at(-1), s = stand(g), nodig = Math.ceil(s.op * DREMPEL) - s.heb;
  toon(`<section class="held">${maat ? `<button class="kaal" data-item="${maat}" aria-label="${esc(W().naam(maat))}">${plaat(maat, { groot: true })}</button><p class="maatnaam">${esc(W().naam(maat, S.taal))}</p>` : S.wereld === 'poke' ? '<div class="pokebal groot"></div><p class="maatnaam">Vang je eerste Pokémon!</p>' : `${`<span class="plaat"><img crossorigin="anonymous" src="${W().img('crafting_table')}" alt=""></span>`}<p class="maatnaam">Ontdek je eerste recept!</p>`}</section>
    ${teller()}<p class="uitleg">${S.reeks >= PER_BONUS ? 'Je bonus staat klaar!' : `Nog ${PER_BONUS - S.reeks} juist tot je bonus`}</p>
    ${talen.length > 1 ? `<div class="talen" role="group" aria-label="Taal">${talen.map((t) => `<button data-taal="${t.id}" aria-pressed="${t.id === S.taal}">${esc(t.naam)}</button>`).join('')}</div>` : ''}
    <a class="knop hoofd" href="#${S.reeks >= PER_BONUS ? 'bonus' : 'oefen'}">${S.reeks >= PER_BONUS ? 'Naar de bonus' : `Oefen ${T().naam}`}</a>
    ${foutKnop()}<div class="duo"><a class="knop" href="#toets">Toets</a><a class="knop" href="#winkel">Winkel</a></div><a class="knop" href="#noten">Muzieknoten</a>
    <label class="veld">Welke woorden?<select data-zet="lijst"><option value="alles">Alle woorden ${T().naam}</option>${lijstKeuze(gekozen(), true)}</select></label>
    ${meer ? `<section class="paneel spiek"><b>Je kent bijna alles!</b><p>Vraag aan mama of papa of ${esc(meer.deel.naam)} open mag: ${esc(meer.deel.info)}.</p><button class="knop" data-doe="ouders">Vraag het nu</button></section>` : ''}
    <section class="paneel"><div class="rij"><b>${esc(g.naam)}</b><span>${s.heb} / ${s.op}</span></div>${balk(s.heb, s.op)}
      ${magKiezen() ? `<button class="knop" data-doe="kies">Kies een nieuwe ${W().groepNaam === 'receptenboek' ? 'reeks recepten' : 'generatie'}</button>` : nodig > 0 && openGroepen().length < W().groepen.length ? `<p>Nog ${nodig} ${W().stuks} en je mag ${S.wereld === 'poke' ? 'een nieuwe generatie' : 'nieuwe recepten'} kiezen.</p>` : ''}</section>`, '');
}

/* Oefenen */
let vraag;
const klas = (k) => (k.kleur ? `g-${k.kleur}` : '');
const achterkant = (k) => `<p class="groot-woord ${klas(k)}">${esc(k.t)}</p><p class="nl">${esc(k.nl)}</p>${k.tip || k.klank ? `<p class="tip">${esc(k.tip ?? k.klank)}</p>` : ''}${k.zin ? `<div class="zin"><p>${esc(k.zin)}</p><p>${esc(k.zinNl)}</p></div>` : ''}
  <div class="luister"><button class="knop klein" data-zeg="${esc(k.t)}">Luister</button>${k.zin ? `<button class="knop klein" data-zeg="${esc(k.zin)}">Hele zin</button>` : ''}</div>`;
const alleVormen = (t) => (basis().find((x) => x.t === t)?.vervoeging ?? []).map((x) => x[0]);
function afleiders(k, veld) {
  const nl = (x) => x.nl.toLowerCase(), alle = alleKaarten('alles').filter((x) => x.t !== k.t && nl(x) !== nl(k) && (x.soort === 'zin') === (k.soort === 'zin'));
  const broers = k.van ? [...(basis().find((x) => x.t === k.van)?.vervoeging ?? [])].map(([t, n]) => ({ t, nl: n })).filter((x) => x.t !== k.t) : [];
  const gewone = alle.filter((x) => !x.van);
  const rang = [...schud(broers), ...schud(gewone.filter((x) => (x.soort ?? x.g ?? '') === (k.soort ?? k.g ?? ''))), ...schud(gewone)];
  if (k.van && k.kleur === 'v') rang.unshift({ t: k.van, nl: k.nl.split(' (')[0] });
  if (k.paar) rang.unshift(...gewone.filter((x) => x.t === k.paar));
  const uit = []; for (const x of rang) { if (uit.length === 3) break; if (x[veld] !== k[veld] && !uit.includes(x[veld])) uit.push(x[veld]); }
  return uit;
}
const voorNl = (k) => `<p class="label">Wat betekent dit?</p><p class="groot-woord ${klas(k)}">${esc(k.t)}</p><button class="knop klein" data-zeg="${esc(k.t)}">Luister</button>`;
let ronde = 'oefen'; // of 'fouten'
function fouten() {
  ronde = 'fouten'; if (S.reeks >= PER_BONUS) return bonus();
  if (moeilijk().length) return stel(moeilijkeKaart());
  vraag = null;
  toon('<h1>Alles weggewerkt!</h1><p class="uitleg">Je hebt nu geen moeilijke woorden meer.</p><a class="knop hoofd" href="#oefen">Gewoon verder oefenen</a><a class="knop" href="#overzicht">Hoe ver sta ik?</a>', '');
}
function oefen() {
  ronde = 'oefen'; if (S.reeks >= PER_BONUS) return bonus();
  stel(volgendeKaart());
}
const typVeld = () => `<form class="typ"><input name="a" lang="${S.taal}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Jouw antwoord" placeholder="Typ hier"><p class="hint" role="status"></p>
      ${T().toetsen ? `<div class="toetsen">${[...T().toetsen].map((c) => `<button type="button" data-toets="${c}">${c}</button>`).join('')}</div>` : ''}<button class="knop hoofd">Controleer</button></form>`;
// Een voorbeeldzin van 3 tot 8 woorden in losse stukjes; twee zinnen na elkaar doen we niet
function zinDelen(zin) {
  const z = (zin ?? '').replace(/\s+([?!:;])/g, '\u00a0$1'), d = z.split(' ');
  return d.length >= 3 && d.length <= 8 && !/[.!?].*\p{L}/u.test(z) ? d : null;
}
function toonBouw() {
  const { delen, volgorde, leg } = vraag, blok = (i, d) => `<button class="knop blok" data-${d}="${i}">${esc(delen[i])}</button>`;
  $('.bouw').innerHTML = `<div class="zinbak" aria-label="Jouw zin">${leg.map((i) => blok(i, 'terug')).join('') || '<span>Tik de woorden in de juiste volgorde</span>'}</div>
    <div class="blokken">${volgorde.map((i) => leg.includes(i) ? `<span class="knop blok leeg" aria-hidden="true">${esc(delen[i])}</span>` : blok(i, 'leg')).join('')}</div>
    <p class="hint" role="status"></p><button class="knop hoofd" data-doe="bouwKlaar" ${leg.length < delen.length ? 'disabled' : ''}>Controleer</button>`;
}
function bouwKlaar() {
  if (vraag.klaar) return;
  const zin = vraag.leg.map((i) => vraag.delen[i]).join(' '), goed = zin === vraag.delen.join(' ');
  if (!goed && !vraag.kans++) { $('.hint').textContent = 'Nog niet helemaal. Tik op een woord om het terug te leggen.'; return; }
  antwoord(goed, null, goed ? null : zin);
}
function stel(k) {
  const b = vak(k), nog = ronde === 'fouten' ? moeilijk().length : 0;
  let soort = b === 0 ? 'nieuw' : b === 1 ? 'naarNl' : /^une? /.test(k.t) && k.g && Math.random() < 0.3 ? 'lidwoord' : b === 2 || !S.typen || k.paar ? 'naarVreemd' : 'typen';
  // Gekende woorden ook eens omgekeerd. Luisteren enkel bij hele woorden: vormen als "il joue" en "ils jouent" klinken gelijk.
  if (b >= 3 && soort !== 'lidwoord' && Math.random() < TERUG) soort = !S.stil && stem() && !k.van && !k.paar && Math.random() < 0.5 ? 'luister' : 'naarNl';
  // De helft van de werkwoordsvormen in een zin laten invullen
  if (k.gat && b >= 2 && Math.random() < 0.5) soort = 'invul';
  const delen = b >= 2 && !['lidwoord', 'invul'].includes(soort) && !k.paar ? zinDelen(k.zin) : null;
  if (delen && Math.random() < BOUW) soort = 'bouw';
  const typ = soort === 'typen' || (soort === 'invul' && b >= 3 && S.typen);
  const extra = soort === 'bouw' || soort === 'lidwoord' || soort === 'luister' || (soort === 'naarNl' && b > 1), isNl = soort === 'naarNl' || soort === 'luister';
  vraag = { k, soort, extra, typ, delen, klaar: false, kans: 0, juist: isNl ? k.nl : soort === 'lidwoord' ? k.t.split(' ')[0] : soort === 'invul' ? k.vorm : soort === 'bouw' ? k.zin : k.t };
  const taal = T().naam;
  const voor = soort === 'nieuw' ? `<p class="label">Nieuw woord</p><p class="groot-woord ${klas(k)}">${esc(k.t)}</p><p class="tip">Tik om te draaien</p>`
    : soort === 'naarNl' ? voorNl(k)
    : soort === 'luister' ? `<p class="label">Luister. Wat betekent dit?</p><button class="knop hoofd klein" data-zeg="${esc(k.t)}">Nog eens luisteren</button><button class="knop klein" data-doe="stil">Ik kan nu niet luisteren</button>`
    : soort === 'invul' ? `<p class="label">${k.regel ? 'Vul het juiste woord in' : `Vul het werkwoord in: ${esc(k.van)}`}</p><p class="groot-woord zinvak">${esc(k.gat.replace('___', '____'))}</p><p class="tip">${esc(k.zinNl)}</p>`
    : soort === 'bouw' ? `<p class="label">Maak deze zin in het ${taal}</p><p class="groot-woord zinvak">${esc(k.zinNl)}</p>`
    : soort === 'lidwoord' ? `<p class="label">Un of une?</p><p class="groot-woord">… ${esc(k.t.replace(/^une? /, ''))}</p><p class="tip">${esc(k.nl)}</p>`
    : `<p class="label">${soort === 'typen' ? `Schrijf in het ${taal}` : `Hoe zeg je dit in het ${taal}?`}</p><p class="groot-woord">${esc(k.nl)}</p>${k.tip ? `<p class="tip">${esc(k.tip)}</p>` : ''}`;
  let onder = '';
  if (isNl || soort === 'naarVreemd') {
    const veld = isNl ? 'nl' : 't';
    onder = `<div class="keuzes">${schud([k[veld], ...afleiders(k, veld)]).map((x) => `<button class="knop keuze" data-antwoord="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  } else if (soort === 'bouw') {
    onder = '<div class="bouw"></div>';
  } else if (typ) {
    onder = typVeld();
  } else if (soort === 'invul') {
    const andere = [...new Set(alleVormen(k.van).map(k.regel ? eerste : werkwoord))].filter((x) => x !== vraag.juist);
    onder = `<div class="keuzes poke">${schud([vraag.juist, ...schud(andere).slice(0, 3)]).map((x) => `<button class="knop keuze" data-antwoord="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  } else if (soort === 'lidwoord') {
    onder = '<div class="keuzes poke"><button class="knop keuze" data-antwoord="un">un</button><button class="knop keuze" data-antwoord="une">une</button></div>';
  }
  toon(`${teller()}${nog ? `<p class="uitleg">Nog ${nog} moeilijk${nog === 1 ? ' woord' : 'e woorden'}</p>` : ''}<div class="kaart" ${soort === 'nieuw' ? 'data-doe="draai" role="button" tabindex="0"' : ''}><div class="binnen"><div class="zijde voor">${voor}</div><div class="zijde achter" inert>${achterkant(k)}</div></div></div><div class="onder">${onder}</div>`, '');
  if (soort === 'bouw') {
    const i = vraag.delen.map((_, n) => n); do vraag.volgorde = schud(i); while (vraag.volgorde.every((x, n) => x === n));
    vraag.leg = []; toonBouw();
  }
  if (soort === 'nieuw' || isNl) spreek(k.t);
}
function draai() { $('.kaart').classList.add('om'); $('.achter').inert = false; $('.voor').inert = true; }
function toonNieuw() {
  if (vraag.klaar) return; vraag.klaar = true;
  S.kaarten[sl(vraag.k.t)] = { b: 1, d: Date.now() + WACHT[1] }; bewaar(); draai(); spreek(vraag.k.t);
  $('.onder').innerHTML = '<a class="knop hoofd" data-doe="verder" href="#oefen">Ik heb het!</a>';
}
function antwoord(goed, tip, gekozen) {
  if (vraag.toets) return toetsAntwoord(goed, tip, gekozen);
  if (vraag.klaar) return; vraag.klaar = true;
  const { k, soort, extra, typ } = vraag, s = S.kaarten[sl(k.t)], nu = Date.now();
  onthoud(s, soort, goed);
  if (extra) { // telt mee voor de bonus, maar het woord zelf moet hij daarna nog tonen
    if (goed) { S.reeks++; verdien(PUNTEN[soort] ?? PUNTEN.kiezen); } else s.b = Math.max(1, s.b - 1);
    s.d = goed ? Math.max(s.d, nu + MIN) : nu + WACHT[1];
  } else if (goed) { if (s.d <= nu) s.b = Math.min(s.b + 1, WACHT.length - 1); s.d = Math.max(s.d, nu + WACHT[s.b]); S.reeks++; verdien(typ ? PUNTEN.typen : PUNTEN.kiezen); }
  else { s.b = Math.max(1, s.b - 2); s.d = nu + WACHT[1]; }
  bewaar(); piep(goed ? GOED : FOUT);
  if (S.reeks >= PER_BONUS - 2) maakBonus();
  document.querySelectorAll('.keuze').forEach((b) => { b.disabled = true; const juist = b.dataset.antwoord === vraag.juist; if (juist) b.classList.add('juist'); else if (b.dataset.antwoord === gekozen) b.classList.add('mis'); });
  $('.teller').outerHTML = teller(); toonPunten();
  setTimeout(() => {
    if (!vraag?.klaar || vraag.k !== k || !$('.kaart')) return;
    draai(); spreek(['invul', 'bouw'].includes(soort) ? k.zin : k.t);
    $('.onder').innerHTML = `<p class="oordeel ${goed ? 'ok' : 'nok'}" role="status">${goed ? tip ?? willekeurig(T().lof) : `${gekozen ? `Jij ${typ ? 'schreef' : soort === 'bouw' ? 'maakte' : 'koos'}: ${esc(gekozen.replace(/[.!?\s]+$/, ''))}. ` : ''}Dit woord komt straks terug.`}</p>
      <button class="knop hoofd" data-doe="verder">${S.reeks >= PER_BONUS ? 'Naar de bonus' : 'Verder'}</button>`;
    $('.onder .hoofd').focus({ preventScroll: true });
  }, typ || soort === 'bouw' ? 0 : 650);
}

/* Muzieknoten: zie noten.js */
// Veel boventonen, want een telefoonluidspreker geeft de lage grondtoon van de fasleutel niet weer
function pianoToon(ctx, f, t) {
  const sterk = [0, 1, 0.65, 0.4, 0.28, 0.16, 0.1, 0.06], o = ctx.createOscillator(), g = ctx.createGain();
  o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(sterk.length), new Float32Array(sterk))); o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.008); g.gain.exponentialRampToValueAtTime(0.1, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.45);
}
function klinkNoot(n) {
  if (S.stil) return;
  try {
    ac ??= new AudioContext(); ac.resume?.();
    pianoToon(ac, noten.toonhoogte(n), ac.currentTime);
  } catch { /* zonder geluid verder */ }
}
const noten = maakNoten({
  staat: () => S.noten, toon: (html) => toon(html, ''), teller, esc, $, willekeurig, klink: klinkNoot, nogBonus: () => S.reeks < PER_BONUS,
  geef(n, feest) { verdien(n); bewaar(); piep(feest ? FEEST : GOED); },
  beloon(goed, soort) { if (goed) { S.reeks++; verdien({ zet: PUNTEN.zetNoot, piano: PUNTEN.pianoNoot }[soort] ?? PUNTEN.noot); } bewaar(); if (S.reeks >= PER_BONUS - 2) maakBonus(); },
});
function notenspel() { ronde = 'notenspel'; if (S.reeks >= PER_BONUS) return bonus(); noten.spel(); }

/* Bonus */
let volgende;
function maakBonus() {
  if (volgende?.wereld === S.wereld) return volgende;
  const ids = openGroepen().flatMap(W().ids), nog = ids.filter((i) => !V().van[i]);
  const id = willekeurig(nog.length ? nog : ids), g = openGroepen().find((x) => W().ids(x).includes(id));
  const b = { wereld: S.wereld, id, antwoord: id };
  if (S.wereld === 'mc' && Math.random() < 0.5) {
    const delen = [...new Set(recepten[id].rooster.filter(Boolean))];
    b.mist = b.antwoord = willekeurig(delen);
    const pool = [...new Set(mc.groepen.filter((x) => V().open.includes(x.id)).flatMap((x) => x.recepten.flatMap((r) => r.rooster)))].filter((x) => x && !delen.includes(x) && x !== id);
    b.keuzes = schud([b.antwoord, ...schud(pool).slice(0, 3)]);
  } else b.keuzes = schud([id, ...schud(W().ids(g).filter((x) => x !== id)).slice(0, 3)]);
  if (S.wereld === 'poke') { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = W().img(id, true); }
  return (volgende = b);
}
const rooster = (r, mist) => `<div class="tafel"><div class="rooster">${r.rooster.map((x) => `<span class="vakje">${!x ? '' : x === mist ? '<b class="vraagteken">?</b>' : `<img crossorigin="anonymous" src="${WERELD.mc.img(x)}" alt="${esc(WERELD.mc.naam(x))}">`}</span>`).join('')}</div><span class="pijl" aria-hidden="true"></span><span class="vakje uit">`;
function bonus() {
  if (S.reeks < PER_BONUS) return void (location.hash = ronde);
  const b = maakBonus(), w = W(); vraag = null; b.klaar = false;
  const beeld = S.wereld === 'poke'
    ? `<div class="gras"><span class="plaat silhouet"><img crossorigin="anonymous" src="${w.img(b.id, true)}" alt="Silhouet van een Pokémon"></span></div>`
    : `${rooster(recepten[b.id], b.mist)}${b.mist ? `<img crossorigin="anonymous" src="${w.img(b.id)}" alt="${esc(w.naam(b.id))}">` : '<b class="vraagteken">?</b>'}</span></div>`;
  const mag = (x) => !b.weg?.includes(x) && x !== b.mis;
  const hulp = b.aanbod ? `<p class="oordeel nok" role="status">Dat is het niet!</p><button class="knop hoofd" data-doe="kans">Tweede kans${kansPrijs() ? ` (${kansPrijs()} punten)` : ''}</button><button class="knop" data-doe="laat">${S.wereld === 'poke' ? 'Laat maar gaan' : 'Laat maar'}</button>`
    : !b.weg && !b.mis && S.punten >= PRIJS.hint ? `<button class="knop klein" data-doe="hint">Hint: 2 foute weg (${PRIJS.hint} punten)</button>` : '';
  const keuze = (x) => S.wereld === 'poke' ? esc(w.naam(x)) : `<img crossorigin="anonymous" src="${w.img(x)}" alt=""><span>${esc(w.naam(x, S.taal))}</span>`;
  toon(`<h1>${w.bonus}</h1><p class="uitleg">${S.wereld === 'poke' ? 'Welke Pokémon is dit?' : b.mist ? 'Wat ontbreekt er?' : 'Wat maak je hiermee?'}</p>${beeld}<div class="onder"><div class="keuzes ${S.wereld}">${b.keuzes.map((x) => `<button class="knop keuze ${x === b.mis ? 'mis' : ''}" data-bonus="${x}" ${mag(x) && !b.aanbod ? '' : 'disabled'}>${keuze(x)}</button>`).join('')}</div>${hulp}</div>`, '');
  const im = $('.silhouet img');
  if (im) im.onerror = () => { $('main').innerHTML = '<h1>Geen internet</h1><p class="uitleg">De Pokémon kan niet geladen worden. Je bonus blijft bewaard.</p><button class="knop hoofd" data-doe="bonus">Probeer opnieuw</button>'; };
}
function bonusAntwoord(x) {
  const b = volgende; if (!b || b.klaar || b.aanbod) return;
  if (x !== b.antwoord && !b.mis && S.punten >= kansPrijs()) { b.mis = x; b.aanbod = true; piep(FOUT); return bonus(); }
  bonusKlaar(x === b.antwoord);
}
// Een fout kost standaard niets; ouders kunnen de tweede kans betalend maken
const kansPrijs = () => (S.betaaldeKans ? PRIJS.kans : 0);
const betaal = (n) => { if (S.punten < n) return false; S.punten -= n; bewaar(); toonPunten(); return true; };
function hint() {
  const b = volgende; if (!b || b.klaar || b.weg || b.mis || !betaal(PRIJS.hint)) return;
  b.weg = schud(b.keuzes.filter((x) => x !== b.antwoord)).slice(0, 2); bonus();
}
function kans() { const b = volgende; if (b?.aanbod && betaal(kansPrijs())) { b.aanbod = false; bonus(); } }
function laat() { if (volgende?.aanbod) bonusKlaar(false); }
function bonusKlaar(goed) {
  const b = volgende; b.klaar = true;
  const eerste = !V().van[b.id], w = W(), kon = magKiezen();
  S.reeks = 0; volgende = null;
  if (goed) { V().van[b.id] ??= 1; V().maat ??= b.id; verdien(PUNTEN.bonus); }
  bewaar(); toonPunten(); piep(goed ? FEEST : FOUT);
  $('.silhouet')?.classList.add('toon');
  const vr = (id) => `<span class="g-naam">${esc(w.naam(id, S.taal))}</span>`;
  const titel = S.wereld === 'poke' ? (goed ? (eerste ? 'Gevangen!' : 'Juist!') : 'Ontsnapt!') : goed ? (eerste ? 'Recept ontdekt!' : 'Juist!') : 'Mislukt!';
  if (S.wereld === 'mc') $('.tafel').outerHTML = `${rooster(recepten[b.id])}<img crossorigin="anonymous" src="${w.img(b.id)}" alt=""></span></div>`;
  $('main h1').textContent = titel;
  $('main .uitleg').innerHTML = w.naam(b.id) === w.naam(b.id, S.taal) ? (S.taal === w.bekend ? `Dit is ${vr(b.id)}` : `In het ${T().naam} is het ook ${vr(b.id)}`) : `${esc(w.naam(b.id))} is in het ${T().naam} ${vr(b.id)}`;
  spreek(w.naam(b.id, S.taal));
  $('.onder').innerHTML = `<p class="oordeel ${goed ? 'ok' : 'nok'}" role="status">${goed ? `+${PUNTEN.bonus} punten` : b.mist ? `Het was ${esc(w.naam(b.mist, S.taal))}. Je krijgt later een nieuwe kans.` : 'Je komt elkaar nog wel tegen.'}</p>
    <div class="luister"><button class="knop klein" data-zeg="${esc(w.naam(b.id, S.taal))}">Luister</button></div>
    ${!kon && magKiezen() ? `<button class="knop hoofd" data-doe="kies">Kies ${S.wereld === 'poke' ? 'een nieuwe generatie' : 'nieuwe recepten'}!</button>` : ''}
    <button class="knop ${!kon && magKiezen() ? '' : 'hoofd'}" data-doe="verder">Verder oefenen</button>`;
}

/* Toets: één lijst, geen hulp, score op het einde */
let toetsNu;
const toetsKaarten = (l) => l.kaarten.flatMap((k) => [{ ...k, kleur: k.soort === 'werkwoord' ? 'w' : k.g ?? '' }, ...vormen(k)]);
const score = (t) => `${+t.g} / ${+t.n}`;
function toets() {
  if (toetsNu?.taal === S.taal) return toetsNu.i < toetsNu.kaarten.length ? toetsVraag() : toetsUitslag();
  const lijsten = actief(), nu = S.toetsLijst?.[S.taal] ?? S.lijst[S.taal], l = lijsten.find((x) => x.id === nu) ?? lijsten[0], oud = S.toets[S.taal]?.[l.id];
  toon(`<h1>Toets ${esc(T().naam)}</h1><p class="uitleg">Geen hulp en geen geluid. Je ziet pas op het einde wat juist was.</p>
    <label class="veld">Welke lijst?<select data-zet="toetsLijst">${lijstKeuze(l.id)}</select></label>
    <p class="uitleg">${meervoud(Math.min(TOETS_MAX, toetsKaarten(l).length), 'vraag', 'vragen')}${oud ? `, vorige keer ${score(oud)}` : ''}</p>
    <button class="knop hoofd" data-toets-start="typen">Zelf schrijven</button><button class="knop" data-toets-start="kiezen">Kiezen uit vier</button>`, '');
}
function startToets(wijze) {
  const l = woorden[S.taal].lijsten.find((x) => x.id === $('[data-zet=toetsLijst]').value);
  toetsNu = { taal: S.taal, lijst: l, wijze, i: 0, kaarten: schud(toetsKaarten(l)).slice(0, TOETS_MAX), uit: [] }; toets();
}
function toetsVraag() {
  const { kaarten, i, wijze } = toetsNu, k = kaarten[i], typ = wijze === 'typen' && !k.paar;
  vraag = { toets: true, k, soort: 'toets', klaar: false, juist: k.t };
  toon(`<div class="rij"><b>Vraag ${i + 1} van ${kaarten.length}</b><button class="kaal stop" data-doe="stopToets">Stop de toets</button></div>${balk(i, kaarten.length)}
    <div class="kaart"><div class="binnen"><div class="zijde voor"><p class="label">${typ ? 'Schrijf in het' : 'Hoe zeg je dit in het'} ${esc(T().naam)}${typ ? '' : '?'}</p><p class="groot-woord">${esc(k.nl)}</p>${k.van ? `<p class="tip">${esc(k.tip)}</p>` : ''}</div></div></div>
    <div class="onder">${typ ? typVeld() : `<div class="keuzes">${schud([k.t, ...afleiders(k, 't')]).map((x) => `<button class="knop keuze" data-antwoord="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}</div>`, '');
  if (typ) { $('.typ .hoofd').textContent = 'Volgende'; $('.typ input').focus(); }
}
function toetsAntwoord(goed, tip, gekozen) {
  if (vraag.klaar) return; vraag.klaar = true;
  const k = vraag.k, s = S.kaarten[sl(k.t)];
  toetsNu.uit.push({ k, goed, tip, gekozen }); toetsNu.i++;
  // De toets verandert de vakjes niet, maar een fout woord dat hij al leerde komt wel bij de moeilijke woorden
  telDag(goed); if (!goed && s) { s.m = 2; s.f = (s.f ?? 0) + 1; }
  if (toetsNu.i === toetsNu.kaarten.length) {
    const g = toetsNu.uit.filter((x) => x.goed).length;
    (S.toets[S.taal] ??= {})[toetsNu.lijst.id] = { g, n: toetsNu.i, d: dagSleutel() };
    toetsNu.punten = g * PUNTEN[toetsNu.wijze]; verdien(toetsNu.punten);
  }
  bewaar(); toets(); if (toetsNu.i === toetsNu.kaarten.length) piep(FEEST);
}
function toetsUitslag() {
  const { uit, lijst, punten } = toetsNu, g = uit.filter((x) => x.goed).length, fout = uit.filter((x) => !x.goed), deel = g / uit.length;
  vraag = null;
  toon(`<h1>${g} op ${uit.length}</h1><p class="uitleg">${deel === 1 ? 'Alles juist! Knap gedaan.' : deel >= 0.7 ? 'Goed gedaan!' : 'Oefen deze lijst nog even en probeer het dan opnieuw.'} +${punten} punten</p>
    ${fout.length ? `<section class="paneel"><h3>Nog te leren</h3><ul class="lijst uitslag">${fout.map(({ k, gekozen }) => `<li><button data-zeg="${esc(k.t)}"><b class="${klas(k)}">${esc(k.t)}</b><span>${esc(k.nl)}</span><small>Jij: ${esc(gekozen)}</small></button></li>`).join('')}</ul></section>` : ''}
    ${uit.some((x) => x.goed && x.tip) ? `<section class="paneel"><h3>Juist, maar let op de accentjes</h3><ul class="lijst uitslag">${uit.filter((x) => x.goed && x.tip).map(({ k }) => `<li><button data-zeg="${esc(k.t)}"><b class="${klas(k)}">${esc(k.t)}</b><span>${esc(k.nl)}</span></button></li>`).join('')}</ul></section>` : ''}
    <button class="knop hoofd" data-doe="oefenToets">Oefen ${esc(lijst.naam)}</button><button class="knop" data-doe="nieuweToets">Nieuwe toets</button>`, '');
}

/* Puntenwinkel */
function winkel() {
  const rek = (soort, titel) => `<section class="paneel"><h3>${titel}</h3><ul class="rek">${WINKEL.filter((x) => x.soort === soort).map((x) => {
    const heb = S.winkel.heb.includes(x.id), aan = heb && S.winkel.aan[soort] === x.id;
    return `<li><span class="staal ${soort === 'kaart' ? 'k' : ''}" style="background: ${esc(x.css)}"></span><b>${x.naam}</b><button class="knop klein ${heb ? '' : 'hoofd'}" data-koop="${x.id}" ${heb || S.punten >= x.prijs ? '' : 'disabled'} ${heb ? `aria-pressed="${aan}"` : ''}>${aan ? 'Zet uit' : heb ? 'Zet aan' : `${x.prijs} punten`}</button></li>`;
  }).join('')}</ul></section>`;
  toon(`<h1>Puntenwinkel</h1><p class="uitleg">Je hebt ${S.punten} punten.</p>${rek('kaart', 'Kaarten')}${rek(S.wereld, `Achtergronden voor ${S.wereld === 'poke' ? 'Pokémon' : 'Minecraft'}`)}
    <section class="paneel"><h3>Ook met punten</h3><p><b>Hint bij een bonus</b>: ${PRIJS.hint} punten</p><p><b>Tweede kans bij een bonus</b>: ${kansPrijs() ? `${kansPrijs()} punten` : 'gratis'}</p><p><b>${W().speciaal} maken</b>: ${PRIJS_SPECIAAL} punten</p><a class="knop" href="#album">Naar ${S.wereld === 'poke' ? 'de Pokédex' : 'de recepten'}</a></section>`, '');
}
function koop(id) {
  const x = WINKEL.find((w) => w.id === id), top = $('main').scrollTop;
  if (!S.winkel.heb.includes(id)) {
    if (S.punten < x.prijs || !confirm(`${x.naam} kopen voor ${x.prijs} punten?`)) return;
    S.punten -= x.prijs; S.winkel.heb.push(id); S.winkel.aan[x.soort] = id; piep(FEEST);
  } else S.winkel.aan[x.soort] = S.winkel.aan[x.soort] === id ? null : id;
  bewaar(); winkel(); $('main').scrollTop = top;
}

/* Album */
let tab = {};
function album() {
  const open = V().open, g = W().groepen.find((x) => x.id === tab[S.wereld]) ?? openGroepen().at(-1), s = stand(g), isOpen = open.includes(g.id);
  toon(`<h1>${W().album}</h1><div class="tabs">${W().groepen.map((x) => `<button data-tab="${x.id}" aria-pressed="${x === g}" class="${open.includes(x.id) ? '' : 'dicht'}">${esc(x.naam)}</button>`).join('')}</div>
    <div class="rij"><b>${esc(g.sub)}</b><span>${s.heb} / ${s.op} ${W().gevangen}</span></div>${balk(s.heb, s.op)}
    ${isOpen ? `<div class="raster">${W().ids(g).map((id) => V().van[id] ? `<button class="cel heb" data-item="${id}">${plaat(id)}<small>${esc(W().naam(id, S.taal))}</small></button>` : `<span class="cel">${plaat(id, { cls: 'schim', sp: false })}<small>${S.wereld === 'poke' ? 'nr. ' + id : '???'}</small></span>`).join('')}</div>`
      : `<div class="paneel"><p>Nog op slot. ${magKiezen() ? 'Maar jij mag nu kiezen!' : `Verzamel eerst de helft van wat je al open hebt.`}</p>${magKiezen() ? `<button class="knop hoofd" data-open="${g.id}">Open ${esc(g.naam)}</button>` : ''}</div>`}`, 'album');
  $('.tabs [aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
}
const sluitknop = '<button class="knop" data-doe="sluit">Sluiten</button>';
/* Info per Pokémon: woorden in de taal die hij oefent, met Nederlands erbij */
let info;
const STATS = { nl: ['Levens', 'Aanval', 'Verdediging', 'Speciale aanval', 'Speciale verdediging', 'Snelheid'], fr: ['Points de vie', 'Attaque', 'Défense', 'Attaque spéciale', 'Défense spéciale', 'Vitesse'], en: ['Health', 'Attack', 'Defence', 'Special attack', 'Special defence', 'Speed'] };
const MATEN = {
  nl: (h, w) => [`Het is ${h} m groot.`, `Het weegt ${w} kg.`],
  fr: (h, w) => [`Il mesure ${h} m.`, `Il pèse ${w} kg.`],
  en: (h, w) => [`It is ${h} m tall.`, `It weighs ${w} kg.`],
};
async function pokeInfo(id) {
  const vak = $('#info');
  try { info ??= await haal('data/pokemon-info.json'); } catch { vak.innerHTML = '<p>De info kan nu niet geladen worden. Is er internet?</p>'; return; }
  if (!vak.isConnected) return;
  const t = STATS[S.taal] ? S.taal : 'en', [h, w, types, stats, vorige, aanvallen, fr, en] = info.pokemon[id - 1];
  const soort = (x) => `<button class="type" style="background: ${info.types[x].kleur}" data-zeg="${esc(info.types[x][t])}"><b>${esc(info.types[x][t])}</b>${info.types[x][t] === info.types[x].nl ? '' : `<small>${info.types[x].nl}</small>`}</button>`;
  const getal = (x, l) => (x / 10).toLocaleString(l === 'en' ? 'en-GB' : 'fr-BE', { useGrouping: false });
  const zinnen = MATEN[t](getal(h, t), getal(w, t)), nl = MATEN.nl(getal(h, 'nl'), getal(w, 'nl'));
  const familie = [vorige, ...info.pokemon.flatMap((p, i) => (p[4] === +id ? [i + 1] : []))].map(String), lid = (x) => V().van[x] ? `<button class="cel heb" data-item="${x}">${plaat(x)}<small>${esc(W().naam(x, S.taal))}</small></button>` : `<span class="cel">${plaat(x, { cls: 'schim', sp: false })}<small>nr. ${x}</small></span>`;
  const na = familie.slice(1);
  vak.innerHTML = `<p class="genus">${esc(t === 'fr' ? fr : en)}</p><div class="types">${types.map(soort).join('')}</div>
    <ul class="lijst maten">${zinnen.map((z, i) => `<li><button data-zeg="${esc(z)}"><b>${z}</b><span>${nl[i]}</span></button></li>`).join('')}</ul>
    <h3>Stats</h3><ul class="stat">${stats.map((s, i) => `<li><button data-zeg="${STATS[t][i]}"><b>${STATS[t][i]}</b><small>${STATS.nl[i]}</small></button><div class="balk"><b style="width:${Math.min(100, s / 1.8)}%"></b></div><span>${s}</span></li>`).join('')}</ul>
    <h3>Aanvallen</h3><ul class="aanval">${aanvallen.map((m) => { const [f, e, ty, kracht] = info.moves[m], naam = t === 'fr' ? f : e; return `<li style="--t: ${info.types[ty].kleur}"><button data-zeg="${esc(naam)}"><b>${esc(naam)}</b><small>${naam === e ? '' : `${esc(e)}, `}${info.types[ty].nl.toLowerCase()}</small></button><span>${kracht ? `${kracht}<small>kracht</small>` : ''}</span></li>`; }).join('')}</ul>
    ${vorige || na.length ? `<h3>Evolutie</h3>${vorige ? `<p>Komt van</p><div class="familie">${lid(familie[0])}</div>` : ''}${na.length ? `<p>Kan worden</p><div class="familie">${na.map(lid).join('')}</div>` : ''}` : ''}`;
}
const hertekenItem = (id) => { const t = $('main').scrollTop; route(); $('main').scrollTop = t; item(id); };
function item(id) {
  const sp = V().van[id] === 2, heeftSp = V().van[id] >= 2, n = W().naam(id, S.taal);
  venster.innerHTML = `${plaat(id, { groot: true })}<h2>${esc(n)}</h2><p>${esc(W().naam(id))}${sp ? ` · ${W().speciaal}` : ''}</p>${S.wereld === 'mc' ? `${rooster(recepten[id])}<img crossorigin="anonymous" src="${W().img(id)}" alt=""></span></div><ul class="delen">${[...new Set(recepten[id].rooster.filter(Boolean))].map((x) => `<li><button class="kaal" data-zeg="${esc(W().naam(x, S.taal))}"><b>${esc(W().naam(x, S.taal))}</b> ${esc(W().naam(x))}</button></li>`).join('')}</ul>` : ''}
    ${heeftSp ? `<div class="talen" role="group" aria-label="Uiterlijk"><button data-vorm="3" data-van="${id}" aria-pressed="${!sp}">Gewoon</button><button data-vorm="2" data-van="${id}" aria-pressed="${sp}">${W().speciaal}</button></div>` : ''}
    <button class="knop" data-zeg="${esc(n)}">Luister</button>
    ${V().maat === id ? '<p class="tip">Staat op je startscherm</p>' : `<button class="knop" data-maat="${id}">Zet op mijn startscherm</button>`}
    ${heeftSp ? '' : `<button class="knop hoofd" data-speciaal="${id}" ${S.punten < PRIJS_SPECIAAL ? 'disabled' : ''}>Maak ${W().speciaal.toLowerCase()} (${PRIJS_SPECIAAL} punten)</button>${S.punten < PRIJS_SPECIAAL ? `<p class="tip">Nog ${PRIJS_SPECIAAL - S.punten} punten te gaan</p>` : ''}`}${S.wereld === 'poke' ? '<div id="info"></div>' : ''}<div class="vast">${sluitknop}</div>`;
  if (!venster.open) venster.showModal();
  if (S.wereld === 'poke') pokeInfo(id);
}
function kies() {
  venster.innerHTML = `<h2>Wat wil je openen?</h2><div class="keuzes een">${W().groepen.filter((g) => !V().open.includes(g.id)).map((g) => `<button class="knop keuze" data-open="${g.id}"><span>${esc(g.naam)}</span><small>${esc(g.sub)}</small></button>`).join('')}</div>${sluitknop}`;
  if (!venster.open) venster.showModal();
}

/* Woorden */
const spiekbrief = () => !woorden[S.taal].spiekbrief ? '' : `<details class="paneel spiek"><summary><b>Spiekbriefje</b></summary>${woorden[S.taal].spiekbrief.filter((r) => !r.deel || actief().some((l) => r.deel.includes(l.deel))).map((r) => `<section><h3>${esc(r.titel)}</h3><p>${esc(r.uitleg)}</p><ul class="lijst">${r.rijen.map(([t, n, g]) => `<li><button data-zeg="${esc(t)}"><b class="${g ? 'g-' + g : ''}">${esc(t)}</b><span>${esc(n)}</span></button></li>`).join('')}</ul></section>`).join('')}</details>`;
function woordenScherm() {
  toon(`<h1>Mijn woorden</h1><a class="knop hoofd" href="#overzicht">Hoe ver sta ik?</a><p class="uitleg">${S.stil ? 'Het geluid staat uit.' : 'Tik op een woord om het te horen.'}</p><div class="legende">${basis().some((k) => k.g) ? '<span class="g-m">mannelijk</span><span class="g-v">vrouwelijk</span>' : ''}<span class="g-w">werkwoord</span></div>${spiekbrief()}${actief().map((l, i, ls) => {
    const ken = l.kaarten.filter((k) => vak(k) >= 3).length;
    const d = l.deel !== ls[i - 1]?.deel && delen().find((x) => x.id === l.deel);
    return `${d ? `<h2 class="deelkop">${esc(d.naam)}<small>${esc(d.info)}</small></h2>` : ''}<details class="paneel" ${ls.length < 3 ? 'open' : ''}><summary><div class="rij"><b>${esc(l.kort)}</b><span>${ken} / ${l.kaarten.length} gekend</span></div>${balk(ken, l.kaarten.length)}</summary><ul class="lijst">${l.kaarten.map((k) => `<li><button data-zeg="${esc(k.t)}"><b class="${k.soort === 'werkwoord' ? 'g-w' : k.g ? 'g-' + k.g : ''}">${esc(k.t)}${k.soort === 'adjectief' ? `, ${esc(k.v)}` : ''}</b><span>${esc(k.nl)}</span><i class="${vak(k) >= 3 ? 'vol' : vak(k) ? 'half' : ''}" role="img" aria-label="${vak(k) >= 3 ? 'gekend' : vak(k) ? 'bezig' : 'nieuw'}"></i></button></li>`).join('')}</ul></details>`;
  }).join('')}<button class="knop" data-doe="ouders">Voor mama en papa</button>`, 'woorden');
}

/* Overzicht */
const graad = (k) => (vak(k) >= 3 ? 'gekend' : vak(k) ? 'bezig' : 'nieuw');
const bol = (k) => `<i class="${{ gekend: 'vol', bezig: 'half', nieuw: '' }[graad(k)]}" role="img" aria-label="${graad(k)}"></i>`;
const tel = (ks) => ks.reduce((n, k) => { n[graad(k)]++; return n; }, { gekend: 0, bezig: 0, nieuw: 0 });
function cijfers() {
  const lijsten = actief(), kaarten = basis();
  const dagen = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const [goed, tot] = S.dagen[S.taal]?.[dagSleutel(d)] ?? [0, 0]; return { naam: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()], goed: +goed, tot: +tot }; });
  const van = (f) => kaarten.filter(f).flatMap(vormen);
  const grammatica = [
    ['Werkwoordsvormen', van((k) => k.vervoeging && k.soort !== 'regel')],
    ['Kleine woorden (le, mon, du …)', van((k) => k.soort === 'regel')],
    ['Meervouden', van((k) => k.meervoud)],
    ['Vrouwelijke vormen', van((k) => k.soort === 'adjectief')],
    ['Zinnen en vragen', kaarten.filter((k) => k.soort === 'zin')],
  ].filter(([, ks]) => ks.length);
  const lid = S.gram[S.taal] ?? [];
  return {
    toetsen: lijsten.filter((l) => S.toets[S.taal]?.[l.id]).map((l) => [l.naam, S.toets[S.taal][l.id]]),
    lijsten, kaarten, dagen, grammatica, tot: tel(kaarten),
    week: { dagen: dagen.filter((d) => d.tot).length, tot: dagen.reduce((n, d) => n + d.tot, 0), goed: dagen.reduce((n, d) => n + d.goed, 0) },
    lidwoord: kaarten.some((k) => k.g) ? (lid.length ? `${lid.filter(Boolean).length} van de laatste ${lid.length} juist` : 'nog niet geoefend') : null,
    lastig: moeilijk().sort((a, b) => S.kaarten[sl(b.t)].f - S.kaarten[sl(a.t)].f).slice(0, 8),
  };
}
const meervoud = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const weekTekst = (w) => (w.tot ? `${meervoud(w.dagen, 'dag', 'dagen')} geoefend, ${w.goed} van de ${meervoud(w.tot, 'vraag', 'vragen')} juist` : 'Nog niets geoefend in de laatste 7 dagen');
const duur = (ms) => (ms < MIN ? `${ms / 1e3} seconden` : ms < DAG ? `${ms / MIN} minuten` : ms === DAG ? '1 dag' : `${ms / DAG} dagen`);
const VRAAGSOORT = ['', 'Je kiest wat het betekent', `Je kiest het woord in de vreemde taal`, 'Je schrijft het zelf'];
const uitleg = () => `<details class="paneel spiek"><summary><b>Hoe werkt dit?</b></summary>
  <section><h3>Vakjes</h3><p>Elk woord zit in een vakje. Juist? Dan gaat het een vakje omhoog en blijft het langer weg. Fout? Dan zakt het en komt het snel terug.</p>
    <table><tr><th>Vakje</th><th>Komt terug na</th><th>Vraag</th></tr>${WACHT.slice(1).map((ms, i) => `<tr><td>${i + 1}</td><td>${duur(ms)}</td><td>${VRAAGSOORT[Math.min(i + 1, S.typen ? 3 : 2)]}</td></tr>`).join('')}</table>
    <p>Vanaf vakje 3 telt een woord als <b>gekend</b>. Daarom moet je pas schrijven als een woord een dag later terugkomt.</p></section>
  <section><h3>Extra vragen</h3><p>Un of une, luisteren, omgekeerde vragen en zinnen bouwen geven punten, maar het woord gaat er niet door omhoog. Een fout telt er wel een beetje.</p></section>
  <section><h3>Moeilijke woorden</h3><p>Na een fout is een woord moeilijk, tot je het twee keer juist hebt.</p></section>
  <section><h3>Waar staat dat allemaal?</h3><p>Alleen op dit toestel, in deze browser. Wis je de gegevens van de browser, dan is alles weg. Met de reservecode (bij Woorden, Voor mama en papa) kan je alles terugzetten of naar een ander toestel brengen.</p></section></details>`;
function overzicht() {
  const c = cijfers(), top = Math.max(1, ...c.dagen.map((d) => d.tot)), deel = (n) => (100 * n) / c.kaarten.length;
  const rij = (k) => `<li><button data-zeg="${esc(k.t)}"><b class="${klas(k)}">${esc(k.t)}</b><span>${esc(k.nl)}</span>${bol(k)}</button></li>`;
  toon(`<h1>Hoe ver sta ik?</h1>
    ${talen.length > 1 ? `<div class="talen" role="group" aria-label="Taal">${talen.map((t) => `<button data-taal="${t.id}" aria-pressed="${t.id === S.taal}">${esc(t.naam)}</button>`).join('')}</div>` : ''}
    <section class="paneel"><h3>Woorden en zinnetjes</h3><div class="balk drie"><b style="width:${deel(c.tot.gekend)}%"></b><b class="half" style="width:${deel(c.tot.bezig)}%"></b></div>
      <div class="stats"><p><b>${c.tot.gekend}</b>gekend</p><p><b>${c.tot.bezig}</b>bezig</p><p><b>${c.tot.nieuw}</b>nieuw</p></div></section>
    <section class="paneel"><h3>Laatste 7 dagen</h3><div class="week" aria-hidden="true">${c.dagen.map((d) => `<div><small>${d.tot || ''}</small><i style="height:${(56 * d.tot) / top}px"></i><span>${d.naam}</span></div>`).join('')}</div><p>${weekTekst(c.week)}</p></section>
    <section class="paneel"><h3>Grammatica</h3>${c.lidwoord ? `<div class="rij"><b>Un of une</b><span>${c.lidwoord}</span></div>` : ''}${c.grammatica.map(([naam, ks]) => { const n = tel(ks).gekend; return `<details><summary><div class="rij"><b>${naam}</b><span>${n} / ${ks.length} gekend</span></div>${balk(n, ks.length)}</summary><ul class="lijst">${ks.map(rij).join('')}</ul></details>`; }).join('')}</section>
    <section class="paneel"><h3>Moeilijke woorden</h3>${c.lastig.length ? `<ul class="lijst">${c.lastig.map(rij).join('')}</ul>${foutKnop()}` : '<p>Er zijn nu geen moeilijke woorden.</p>'}</section>
    ${c.toetsen.length ? `<section class="paneel"><h3>Laatste toetsen</h3>${c.toetsen.map(([n, t]) => `<div class="rij"><b>${esc(n)}</b><span>${score(t)}</span></div>`).join('')}</section>` : ''}
    ${uitleg()}<a class="knop" href="#woorden">Bekijk alle woorden</a><button class="knop" data-doe="deel">Deel een samenvatting</button><button class="knop" data-doe="druk">Druk de woordenlijst af</button><p class="uitleg" role="status" id="melding"></p>`, 'woorden');
}
function samenvatting() {
  const c = cijfers();
  return [`Woordenvanger ${T().naam}, ${new Date().toLocaleDateString('nl-BE')}`, '', `Woorden en zinnetjes: ${c.tot.gekend} gekend, ${c.tot.bezig} bezig, ${c.tot.nieuw} nieuw`, `Laatste 7 dagen: ${weekTekst(c.week)}`, '',
    'Grammatica (gekend):', ...(c.lidwoord ? [`- Un of une: ${c.lidwoord}`] : []), ...c.grammatica.map(([n, ks]) => `- ${n}: ${tel(ks).gekend} / ${ks.length}`), '',
    'Lijsten (gekend):', ...c.lijsten.map((l) => `- ${l.naam}: ${tel(l.kaarten).gekend} / ${l.kaarten.length}`),
    ...(c.toetsen.length ? ['', 'Laatste toetsen:', ...c.toetsen.map(([n, t]) => `- ${n}: ${score(t)}`)] : []),
    ...(c.lastig.length ? ['', 'Moeilijke woorden:', ...c.lastig.map((k) => `- ${k.t} = ${k.nl}`)] : [])].join('\n');
}
async function deel() {
  const text = samenvatting();
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text); $('#melding').textContent = 'Gekopieerd! Plak het in een bericht.';
  } catch (e) { if (e.name !== 'AbortError') $('#melding').textContent = 'Delen lukt niet op dit toestel.'; }
}
function druk() {
  const c = cijfers();
  $('#druk').innerHTML = `<h1>Woordenvanger ${esc(T().naam)}</h1><p>${new Date().toLocaleDateString('nl-BE')}: ${c.tot.gekend} gekend, ${c.tot.bezig} bezig, ${c.tot.nieuw} nieuw</p>${c.lijsten.map((l) => `<section><h2>${esc(l.naam)}</h2><table>${l.kaarten.flatMap((k) => [k, ...vormen(k)]).map((k) => `<tr><td>${k.van ? '&emsp;' : ''}${esc(k.t)}</td><td>${esc(k.nl)}</td><td>${graad(k)}</td></tr>`).join('')}</table></section>`).join('')}`;
  window.print();
}

const BRON = { deels: 'Voorlopig: nog na te kijken met het boekje.', gok: 'Voorlopig: de inhoud is een vermoeden.', lijst: '', boek: '' };
function modules() {
  if (!delen().length) return `<h3>Modules</h3><p>${esc(T().naam)} heeft geen modules. Kies Frans op het startscherm om modules aan te zetten.</p>`;
  const meer = klaarVoorMeer(), ks = basis(), groepen = [...new Set(delen().map((d) => d.groep))];
  return `<h3>Welke woorden ${esc(T().naam)}?</h3><p>Nu ${ks.filter((k) => vak(k) >= 3).length} van de ${ks.length} gekend. Zet je iets uit, dan blijft zijn voortgang bewaard.</p>
    ${meer ? `<p><b>Hij kent bijna alles.</b> Er mag een module bij.</p><button class="knop hoofd" data-deel-aan="${meer.deel.id}">Zet ${esc(meer.deel.naam)} aan</button>` : ''}
    ${groepen.map((g) => `<details class="modules"><summary><b>${esc(g)}</b></summary>${g.startsWith('Off') ? '<p>De Vlaamse woordenlijst voor het einde van het zesde leerjaar, in een logische volgorde. Woorden die ook in een module zitten, tellen één keer.</p>' : ''}${delen().filter((d) => d.groep === g).map((d) => { const ls = lijstenVan(d.id), n = ls.filter(isAan).length, w = uniek(ls.flatMap((l) => l.kaarten)); return `<div class="module"><label class="vink"><input type="checkbox" data-deel="${d.id}" ${n === ls.length ? 'checked' : ''} ${n && n < ls.length ? 'data-half' : ''}><span><b>${esc(d.naam)}</b> ${esc(d.info)}<small>${w.filter((k) => vak(k) >= 3).length} / ${w.length} gekend. ${BRON[d.bron]}</small></span></label><details><summary>Kies per lijst</summary>${ls.map((l) => `<label class="vink"><input type="checkbox" data-lijst="${esc(l.id)}" ${isAan(l) ? 'checked' : ''}><span>${esc(l.kort)}<small>${esc(l.kaarten.slice(0, 4).map((k) => k.t).join(', '))} …</small></span></label>`).join('')}</details></div>`; }).join('')}</details>`).join('')}`;
}
const halve = () => venster.querySelectorAll('[data-half]').forEach((x) => { x.indeterminate = true; });
// Zet lijsten aan of uit; er blijft altijd minstens één lijst over
function zetLijsten(ls, aan) {
  const oud = S.aan[S.taal]; S.aan[S.taal] = { ...oud, ...Object.fromEntries(ls.map((l) => [l.id, aan])) };
  const mag = actief().length > 0; if (!mag) { if (oud) S.aan[S.taal] = oud; else delete S.aan[S.taal]; } else bewaar();
  const open = [...venster.querySelectorAll('details')].map((d) => d.open), plek = venster.scrollTop;
  ouders(mag ? '' : 'Er moet minstens één lijst aan blijven.');
  venster.querySelectorAll('details').forEach((d, i) => { d.open = open[i]; }); venster.scrollTop = plek; herteken = true;
}
let herteken = false;
const ververs = () => { if (herteken) { herteken = false; laatste = []; if (!['#oefen', '#fouten', '#bonus', '#toets'].includes(location.hash)) route(); } };
venster.addEventListener('close', ververs);
function ouders(melding = '') {
  venster.innerHTML = `<h2>Voor mama en papa</h2>${modules()}<h3>Instellingen</h3><label class="vink"><input type="checkbox" data-zet="typen" ${S.typen ? 'checked' : ''}> Gekende woorden laten typen</label><label class="vink"><input type="checkbox" data-zet="betaaldeKans" ${S.betaaldeKans ? 'checked' : ''}> Tweede kans na een fout bij de bonus kost ${PRIJS.kans} punten</label><label class="vink"><input type="checkbox" data-zet="geluid" ${S.geluid ? 'checked' : ''}> Piepjes bij juist en fout</label>
    <h3>Reservecode</h3><p>Zijn voortgang staat enkel op deze telefoon. Bewaar deze code af en toe ergens anders, bijvoorbeeld in een mailtje.</p><button class="knop" data-doe="kopieer">Kopieer reservecode</button>
    <label class="veld">Code terugzetten<textarea rows="3" id="code" placeholder="Plak hier de code"></textarea></label><button class="knop" data-doe="herstel">Terugzetten</button><p role="status"><b>${esc(melding)}</b></p>${sluitknop}`;
  halve(); if (!venster.open) venster.showModal();
}
const inpakken = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S))));
const uitpakken = (c) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s/g, '')), (x) => x.charCodeAt(0))));

/* ---------- Sturen ---------- */
function route() {
  if (venster.open) venster.close();
  if (!S.wereld) return kiesWereld();
  const scherm = { oefen, fouten, bonus, album, woorden: woordenScherm, overzicht, toets, winkel, noten: noten.overzicht, notenspel, notenrace: noten.race }[location.hash.slice(1)] ?? thuis;
  scherm();
}
const doe = {
  wissel() { S.wereld = S.wereld === 'poke' ? 'mc' : 'poke'; bewaar(); if (['#oefen', '#fouten', '#bonus'].includes(location.hash)) location.hash = ''; else route(); },
  draai: toonNieuw, kies, ouders, bonus,
  verder() { if (location.hash !== `#${ronde}`) location.hash = ronde; else route(); },
  stil() { zetStil(!S.stil); }, deel, druk, bouwKlaar, hint, kans, laat,
  stopToets() { if (confirm('De toets stoppen? Je antwoorden tellen dan niet.')) { toetsNu = null; location.hash = ''; } },
  nieuweToets() { toetsNu = null; toets(); },
  oefenToets() { S.lijst[S.taal] = toetsNu.lijst.id; toetsNu = null; bewaar(); location.hash = 'oefen'; },
  zetNoot: noten.zetNoot, meerNoten() { noten.meer(); bewaar(); noten.overzicht(); },
  sluit() { venster.close(); ververs(); },
  async kopieer() { try { await navigator.clipboard.writeText(inpakken()); ouders('Gekopieerd!'); } catch { ouders('Kopiëren lukt niet. De code staat in het vak hieronder.'); $('#code').value = inpakken(); } },
  herstel() {
    let o; try { o = uitpakken($('#code').value); } catch { /* ongeldig */ }
    if (!geldig(o)) return ouders('Deze code klopt niet. Er is niets veranderd.');
    if (!confirm('De voortgang op deze telefoon wordt vervangen. Doorgaan?')) return;
    S = { ...LEEG(), ...o }; if (!talen.some((t) => t.id === S.taal)) S.taal = talen[0].id; bewaar(); location.reload();
  },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-zeg],[data-antwoord],[data-bonus],[data-item],[data-maat],[data-speciaal],[data-vorm],[data-open],[data-tab],[data-toets],[data-toets-start],[data-koop],[data-leg],[data-terug],[data-taal],[data-wereld]:not(html),[data-deel-aan],[data-noot],[data-race],[data-klink],[data-balk],[data-schuif],[data-sleutel],[data-doe]');
  if (!el) return; const d = el.dataset;
  if (d.zeg) spreek(d.zeg);
  else if (d.antwoord) antwoord(d.antwoord === vraag.juist, null, d.antwoord === vraag.juist ? null : d.antwoord);
  else if (d.bonus) bonusAntwoord(d.bonus);
  else if (d.item) { item(d.item); venster.scrollTop = 0; }
  else if (d.maat) { V().maat = d.maat; bewaar(); item(d.maat); }
  else if (d.speciaal) { if (S.punten >= PRIJS_SPECIAAL) { S.punten -= PRIJS_SPECIAAL; V().van[d.speciaal] = 2; bewaar(); piep(FEEST); hertekenItem(d.speciaal); } }
  else if (d.vorm) { if (V().van[d.van] >= 2) { V().van[d.van] = +d.vorm; bewaar(); hertekenItem(d.van); } }
  else if (d.open) { if (magKiezen()) { V().open.push(d.open); tab[S.wereld] = d.open; volgende = null; bewaar(); piep(FEEST); venster.close(); if (location.hash === '#album') album(); else location.hash = 'album'; } }
  else if (d.tab) { tab[S.wereld] = d.tab; album(); }
  else if (d.toets) { const i = $('.typ input'); i.setRangeText(d.toets, i.selectionStart, i.selectionEnd, 'end'); i.focus(); }
  else if (d.toetsStart) startToets(d.toetsStart);
  else if (d.koop) koop(d.koop);
  else if (d.leg) { if (!vraag.klaar) { vraag.leg.push(+d.leg); toonBouw(); } }
  else if (d.terug) { if (!vraag.klaar) { vraag.leg = vraag.leg.filter((i) => i !== +d.terug); toonBouw(); } }
  else if (d.taal) laadTaal(d.taal).then(() => { S.taal = d.taal; laatste = []; bewaar(); route(); }, () => alert('Deze taal kan nu niet geladen worden. Is er internet?'));
  else if (d.wereld) { S.wereld = d.wereld; bewaar(); navigator.storage?.persist?.(); route(); }
  else if (d.noot) noten.antwoord(d.noot, el);
  else if (d.race) noten.startRace(d.race);
  else if (d.klink) klinkNoot(d.klink);
  else if (d.balk !== undefined) noten.tik(el, e.clientY);
  else if (d.schuif) noten.schuif(+d.schuif);
  else if (d.sleutel) { noten.sleutel(d.sleutel); bewaar(); noten.overzicht(); }
  else if (d.deelAan) { zetLijsten(lijstenVan(d.deelAan), true); piep(FEEST); }
  else if (d.doe) { e.preventDefault(); doe[d.doe](); }
});
// Pianotoetsen klinken bij het indrukken, niet pas bij het loslaten; click met detail 0 = toetsenbord of schermlezer
const pianoToets = (e) => { const el = e.target.closest('[data-piano]'); if (el) noten.piano(el.dataset.piano, el); };
document.addEventListener('pointerdown', pianoToets);
document.addEventListener('click', (e) => { if (e.detail === 0) pianoToets(e); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.doe === 'draai') { e.preventDefault(); toonNieuw(); } });
document.addEventListener('submit', (e) => {
  e.preventDefault(); const a = e.target.a.value; if (!a.trim() || vraag.klaar) return;
  const r = vraag.soort === 'invul' ? beoordeelVorm(a, vraag.k) : beoordeel(a, vraag.k);
  if (!vraag.toets && r.bijna && !vraag.kans++) { $('.hint').textContent = r.bijna; return; }
  antwoord(!!r.goed, r.tip, r.goed ? null : a.trim());
});
document.addEventListener('change', (e) => {
  const { zet: z, deel, lijst, nootkleur } = e.target.dataset;
  if (nootkleur !== undefined) { S.noten.kleur = e.target.value; bewaar(); return noten.overzicht(); }
  if (deel) return zetLijsten(lijstenVan(deel), e.target.checked);
  if (lijst) return zetLijsten(woorden[S.taal].lijsten.filter((l) => l.id === lijst), e.target.checked);
  if (!z) return;
  if (z === 'lijst') S.lijst[S.taal] = e.target.value;
  else if (z === 'toetsLijst') { (S.toetsLijst ??= {})[S.taal] = e.target.value; bewaar(); return toets(); }
  else S[z] = e.target.checked;
  bewaar();
});
document.documentElement.toggleAttribute('data-stil', S.stil);
addEventListener('hashchange', route);
// Nieuwe woordjes ophalen als de app na een tijd weer geopend wordt
let weg = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) weg = Date.now(); else if (weg && Date.now() - weg > 10 * MIN) location.reload(); });
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

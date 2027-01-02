// Woordenvanger. Instellingen om mee te spelen:
const PER_BONUS = 5;        // zoveel juiste antwoorden voor een bonusronde
const DREMPEL = 0.5;        // deel van een groep dat je moet hebben om een nieuwe te kiezen
const PUNTEN = { kiezen: 10, typen: 20, bonus: 25 };
const TERUG = 0.25;         // deel van de gekende woorden dat omgekeerd gevraagd wordt (de helft daarvan als luistervraag)
const PRIJS_SPECIAAL = 1000; // shiny Pokémon of betoverd voorwerp
const MIN = 60e3, DAG = 864e5;
const WACHT = [0, 20e3, 3 * MIN, 1 * DAG, 3 * DAG, 7 * DAG, 16 * DAG]; // rusttijd per vakje
const SLEUTEL = 'woordenvanger';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const willekeurig = (a) => a[Math.floor(Math.random() * a.length)];
const schud = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const haal = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };

/* ---------- Bewaren ---------- */
const LEEG = () => ({ v: 1, wereld: null, taal: 'fr', lijst: {}, punten: 0, totaal: 0, reeks: 0, kaarten: {}, typen: true, geluid: true, stil: false, dagen: {}, gram: {},
  poke: { open: ['gen1'], van: {}, maat: null }, mc: { open: ['hout'], van: {}, maat: null } });
const geldig = (o) => o && o.v === 1 && ['poke', 'mc'].every((w) => Array.isArray(o[w]?.open) && o[w].van && typeof o[w].van === 'object') && o.kaarten && typeof o.kaarten === 'object' && Number.isFinite(o.punten);
let S = LEEG();
try { const o = JSON.parse(localStorage.getItem(SLEUTEL)); if (geldig(o)) S = { ...S, ...o }; } catch { /* eerste keer */ }
const bewaar = () => localStorage.setItem(SLEUTEL, JSON.stringify(S));

/* ---------- Gegevens ---------- */
const [talen, poke, mc] = await Promise.all(['data/talen.json', 'data/pokemon.json', 'data/minecraft.json'].map(haal));
const T = () => talen.find((t) => t.id === S.taal) ?? talen[0];
const woorden = {};
const laadTaal = async (t) => { woorden[t] ??= await haal(`data/${t}.json`); };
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
function vormen(k) {
  const uit = (k.vervoeging ?? []).map(([t, nl, gat = '', zinNl = '']) => ({ t, nl, van: k.t, kleur: 'w', gat, zin: gat.replace('___', werkwoord(t)), zinNl, tip: `van ${k.t}` }));
  if (k.meervoud) uit.push({ t: k.meervoud[0], nl: k.meervoud[1], van: k.t, kleur: '', zin: '', zinNl: '', tip: `meervoud van ${k.t}` });
  if (k.soort === 'adjectief' && k.v !== k.t) uit.push({ t: k.v, nl: `${k.nl} (voor een meisje)`, van: k.t, kleur: 'v', zin: k.zin, zinNl: k.zinNl, tip: `vrouwelijk van ${k.t}` });
  return uit;
}
function alleKaarten(lijst) {
  const uit = [];
  for (const l of woorden[S.taal].lijsten) {
    if (lijst && lijst !== 'alles' && l.id !== lijst) continue;
    for (const k of l.kaarten) {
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
  let pool = alleKaarten(S.lijst[S.taal] ?? 'alles');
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
function onthoud(s, soort, goed) {
  const dagen = (S.dagen[S.taal] ??= {}), d = (dagen[dagSleutel()] ??= [0, 0]);
  d[0] += goed ? 1 : 0; d[1]++;
  for (const oud of Object.keys(dagen).sort().slice(0, -60)) delete dagen[oud];
  if (soort === 'lidwoord') S.gram[S.taal] = [...(S.gram[S.taal] ?? []), goed ? 1 : 0].slice(-20);
  if (goed) { if (s.m) s.m--; } else { s.m = 2; s.f = (s.f ?? 0) + 1; }
}
const norm = (s) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?,]+/g, ' ').replace(/\s+/g, ' ').trim();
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
  const u = new SpeechSynthesisUtterance(tekst.replace(/[()]/g, '').replace(/ \/ /g, ', '));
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
const kop = () => `<header><div class="lens" aria-hidden="true"></div><div class="stand"><b>Niveau ${niveau()}</b><span>${S.punten} punten</span></div>
  ${geluidKnop()}<button class="wissel" data-doe="wissel">${S.wereld === 'poke' ? 'Naar Minecraft' : 'Naar Pokémon'}</button></header>`;
const nav = (nu) => `<nav>${[['', 'Spelen'], ['album', W().album], ['woorden', 'Woorden']].map(([h, n]) => `<a href="#${h}" ${nu === h ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
function toon(html, nu) {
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
  const maat = V().maat, lijsten = woorden[S.taal].lijsten, nu = S.lijst[S.taal] ?? 'alles';
  const g = openGroepen().at(-1), s = stand(g), nodig = Math.ceil(s.op * DREMPEL) - s.heb;
  toon(`<section class="held">${maat ? `<button class="kaal" data-item="${maat}" aria-label="${esc(W().naam(maat))}">${plaat(maat, { groot: true })}</button><p class="maatnaam">${esc(W().naam(maat, S.taal))}</p>` : S.wereld === 'poke' ? '<div class="pokebal groot"></div><p class="maatnaam">Vang je eerste Pokémon!</p>' : `${`<span class="plaat"><img crossorigin="anonymous" src="${W().img('crafting_table')}" alt=""></span>`}<p class="maatnaam">Ontdek je eerste recept!</p>`}</section>
    ${teller()}<p class="uitleg">${S.reeks >= PER_BONUS ? 'Je bonus staat klaar!' : `Nog ${PER_BONUS - S.reeks} juist tot je bonus`}</p>
    ${talen.length > 1 ? `<div class="talen" role="group" aria-label="Taal">${talen.map((t) => `<button data-taal="${t.id}" aria-pressed="${t.id === S.taal}">${esc(t.naam)}</button>`).join('')}</div>` : ''}
    <a class="knop hoofd" href="#${S.reeks >= PER_BONUS ? 'bonus' : 'oefen'}">${S.reeks >= PER_BONUS ? 'Naar de bonus' : `Oefen ${T().naam}`}</a>
    ${foutKnop()}
    <label class="veld">Welke woorden?<select data-zet="lijst"><option value="alles">Alle woorden ${T().naam}</option>${lijsten.map((l) => `<option value="${esc(l.id)}" ${l.id === nu ? 'selected' : ''}>${esc(l.naam)}</option>`).join('')}</select></label>
    <section class="paneel"><div class="rij"><b>${esc(g.naam)}</b><span>${s.heb} / ${s.op}</span></div>${balk(s.heb, s.op)}
      ${magKiezen() ? `<button class="knop" data-doe="kies">Kies een nieuwe ${W().groepNaam === 'receptenboek' ? 'reeks recepten' : 'generatie'}</button>` : nodig > 0 && openGroepen().length < W().groepen.length ? `<p>Nog ${nodig} ${W().stuks} en je mag ${S.wereld === 'poke' ? 'een nieuwe generatie' : 'nieuwe recepten'} kiezen.</p>` : ''}</section>`, '');
}

/* Oefenen */
let vraag;
const klas = (k) => (k.kleur ? `g-${k.kleur}` : '');
const achterkant = (k) => `<p class="groot-woord ${klas(k)}">${esc(k.t)}</p><p class="nl">${esc(k.nl)}</p>${k.tip || k.klank ? `<p class="tip">${esc(k.tip ?? k.klank)}</p>` : ''}${k.zin ? `<div class="zin"><p>${esc(k.zin)}</p><p>${esc(k.zinNl)}</p></div>` : ''}
  <div class="luister"><button class="knop klein" data-zeg="${esc(k.t)}">Luister</button>${k.zin ? `<button class="knop klein" data-zeg="${esc(k.zin)}">Hele zin</button>` : ''}</div>`;
const alleVormen = (t) => (woorden[S.taal].lijsten.flatMap((l) => l.kaarten).find((x) => x.t === t)?.vervoeging ?? []).map((x) => x[0]);
function afleiders(k, veld) {
  const nl = (x) => x.nl.toLowerCase(), alle = alleKaarten('alles').filter((x) => x.t !== k.t && nl(x) !== nl(k) && (x.soort === 'zin') === (k.soort === 'zin'));
  const broers = k.van ? [...(woorden[S.taal].lijsten.flatMap((l) => l.kaarten).find((x) => x.t === k.van)?.vervoeging ?? [])].map(([t, n]) => ({ t, nl: n })).filter((x) => x.t !== k.t) : [];
  const basis = alle.filter((x) => !x.van);
  const rang = [...schud(broers), ...schud(basis.filter((x) => (x.soort ?? x.g ?? '') === (k.soort ?? k.g ?? ''))), ...schud(basis)];
  if (k.van && k.kleur === 'v') rang.unshift({ t: k.van, nl: k.nl.split(' (')[0] });
  if (k.paar) rang.unshift(...basis.filter((x) => x.t === k.paar));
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
function stel(k) {
  const b = vak(k), nog = ronde === 'fouten' ? moeilijk().length : 0;
  let soort = b === 0 ? 'nieuw' : b === 1 ? 'naarNl' : /^une? /.test(k.t) && k.g && Math.random() < 0.3 ? 'lidwoord' : b === 2 || !S.typen || k.paar ? 'naarVreemd' : 'typen';
  // Gekende woorden ook eens omgekeerd. Luisteren enkel bij hele woorden: vormen als "il joue" en "ils jouent" klinken gelijk.
  if (b >= 3 && soort !== 'lidwoord' && Math.random() < TERUG) soort = !S.stil && stem() && !k.van && !k.paar && Math.random() < 0.5 ? 'luister' : 'naarNl';
  // De helft van de werkwoordsvormen in een zin laten invullen
  if (k.gat && b >= 2 && Math.random() < 0.5) soort = 'invul';
  const extra = soort === 'lidwoord' || soort === 'luister' || (soort === 'naarNl' && b > 1), isNl = soort === 'naarNl' || soort === 'luister';
  vraag = { k, soort, extra, klaar: false, kans: 0, juist: isNl ? k.nl : soort === 'lidwoord' ? k.t.split(' ')[0] : soort === 'invul' ? werkwoord(k.t) : k.t };
  const taal = T().naam;
  const voor = soort === 'nieuw' ? `<p class="label">Nieuw woord</p><p class="groot-woord ${klas(k)}">${esc(k.t)}</p><p class="tip">Tik om te draaien</p>`
    : soort === 'naarNl' ? voorNl(k)
    : soort === 'luister' ? `<p class="label">Luister. Wat betekent dit?</p><button class="knop hoofd klein" data-zeg="${esc(k.t)}">Nog eens luisteren</button><button class="knop klein" data-doe="stil">Ik kan nu niet luisteren</button>`
    : soort === 'invul' ? `<p class="label">Vul het werkwoord in: ${esc(k.van)}</p><p class="groot-woord">${esc(k.gat.replace('___', '____'))}</p><p class="tip">${esc(k.zinNl)}</p>`
    : soort === 'lidwoord' ? `<p class="label">Un of une?</p><p class="groot-woord">… ${esc(k.t.replace(/^une? /, ''))}</p><p class="tip">${esc(k.nl)}</p>`
    : `<p class="label">${soort === 'typen' ? `Schrijf in het ${taal}` : `Hoe zeg je dit in het ${taal}?`}</p><p class="groot-woord">${esc(k.nl)}</p>${k.tip ? `<p class="tip">${esc(k.tip)}</p>` : ''}`;
  let onder = '';
  if (isNl || soort === 'naarVreemd') {
    const veld = isNl ? 'nl' : 't';
    onder = `<div class="keuzes">${schud([k[veld], ...afleiders(k, veld)]).map((x) => `<button class="knop keuze" data-antwoord="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  } else if (soort === 'invul') {
    const andere = [...new Set(alleVormen(k.van).map(werkwoord))].filter((x) => x !== vraag.juist);
    onder = `<div class="keuzes poke">${schud([vraag.juist, ...schud(andere).slice(0, 3)]).map((x) => `<button class="knop keuze" data-antwoord="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  } else if (soort === 'lidwoord') {
    onder = '<div class="keuzes poke"><button class="knop keuze" data-antwoord="un">un</button><button class="knop keuze" data-antwoord="une">une</button></div>';
  } else if (soort === 'typen') {
    onder = `<form class="typ"><input name="a" lang="${S.taal}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Jouw antwoord" placeholder="Typ hier"><p class="hint" role="status"></p>
      ${T().toetsen ? `<div class="toetsen">${[...T().toetsen].map((c) => `<button type="button" data-toets="${c}">${c}</button>`).join('')}</div>` : ''}<button class="knop hoofd">Controleer</button></form>`;
  }
  toon(`${teller()}${nog ? `<p class="uitleg">Nog ${nog} moeilijk${nog === 1 ? ' woord' : 'e woorden'}</p>` : ''}<div class="kaart" ${soort === 'nieuw' ? 'data-doe="draai" role="button" tabindex="0"' : ''}><div class="binnen"><div class="zijde voor">${voor}</div><div class="zijde achter" inert>${achterkant(k)}</div></div></div><div class="onder">${onder}</div>`, '');
  if (soort === 'nieuw' || isNl) spreek(k.t);
}
function draai() { $('.kaart').classList.add('om'); $('.achter').inert = false; $('.voor').inert = true; }
function toonNieuw() {
  if (vraag.klaar) return; vraag.klaar = true;
  S.kaarten[sl(vraag.k.t)] = { b: 1, d: Date.now() + WACHT[1] }; bewaar(); draai(); spreek(vraag.k.t);
  $('.onder').innerHTML = '<a class="knop hoofd" data-doe="verder" href="#oefen">Ik heb het!</a>';
}
function antwoord(goed, tip, gekozen) {
  if (vraag.klaar) return; vraag.klaar = true;
  const { k, soort, extra } = vraag, s = S.kaarten[sl(k.t)], nu = Date.now();
  onthoud(s, soort, goed);
  if (extra) { // telt mee voor de bonus, maar het woord zelf moet hij daarna nog tonen
    if (goed) { S.reeks++; verdien(PUNTEN.kiezen); } else s.b = Math.max(1, s.b - 1);
    s.d = goed ? Math.max(s.d, nu + MIN) : nu + WACHT[1];
  } else if (goed) { if (s.d <= nu) s.b = Math.min(s.b + 1, WACHT.length - 1); s.d = Math.max(s.d, nu + WACHT[s.b]); S.reeks++; verdien(soort === 'typen' ? PUNTEN.typen : PUNTEN.kiezen); }
  else { s.b = Math.max(1, s.b - 2); s.d = nu + WACHT[1]; }
  bewaar(); piep(goed ? GOED : FOUT);
  if (S.reeks >= PER_BONUS - 2) maakBonus();
  document.querySelectorAll('.keuze').forEach((b) => { b.disabled = true; const juist = b.dataset.antwoord === vraag.juist; if (juist) b.classList.add('juist'); else if (b.dataset.antwoord === gekozen) b.classList.add('mis'); });
  $('.teller').outerHTML = teller(); toonPunten();
  setTimeout(() => {
    if (!vraag.klaar || vraag.k !== k || !$('.kaart')) return;
    draai(); spreek(soort === 'invul' ? k.zin : k.t);
    $('.onder').innerHTML = `<p class="oordeel ${goed ? 'ok' : 'nok'}" role="status">${goed ? tip ?? willekeurig(T().lof) : `${gekozen ? `Jij ${soort === 'typen' ? 'schreef' : 'koos'}: ${esc(gekozen)}. ` : ''}Dit woord komt straks terug.`}</p>
      <button class="knop hoofd" data-doe="verder">${S.reeks >= PER_BONUS ? 'Naar de bonus' : 'Verder'}</button>`;
    $('.onder .hoofd').focus({ preventScroll: true });
  }, soort === 'typen' ? 0 : 650);
}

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
  const keuze = (x) => S.wereld === 'poke' ? esc(w.naam(x)) : `<img crossorigin="anonymous" src="${w.img(x)}" alt=""><span>${esc(w.naam(x, S.taal))}</span>`;
  toon(`<h1>${w.bonus}</h1><p class="uitleg">${S.wereld === 'poke' ? 'Welke Pokémon is dit?' : b.mist ? 'Wat ontbreekt er?' : 'Wat maak je hiermee?'}</p>${beeld}<div class="onder"><div class="keuzes ${S.wereld}">${b.keuzes.map((x) => `<button class="knop keuze" data-bonus="${x}">${keuze(x)}</button>`).join('')}</div></div>`, '');
  const im = $('.silhouet img');
  if (im) im.onerror = () => { $('main').innerHTML = '<h1>Geen internet</h1><p class="uitleg">De Pokémon kan niet geladen worden. Je bonus blijft bewaard.</p><button class="knop hoofd" data-doe="bonus">Probeer opnieuw</button>'; };
}
function bonusAntwoord(x) {
  const b = volgende; if (!b || b.klaar) return; b.klaar = true;
  const goed = x === b.antwoord, eerste = !V().van[b.id], w = W(), kon = magKiezen();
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
function item(id) {
  const sp = V().van[id] === 2, n = W().naam(id, S.taal);
  venster.innerHTML = `${plaat(id, { groot: true })}<h2>${esc(n)}</h2><p>${esc(W().naam(id))}${sp ? ` · ${W().speciaal}` : ''}</p>${S.wereld === 'mc' ? `${rooster(recepten[id])}<img crossorigin="anonymous" src="${W().img(id)}" alt=""></span></div><ul class="delen">${[...new Set(recepten[id].rooster.filter(Boolean))].map((x) => `<li><button class="kaal" data-zeg="${esc(W().naam(x, S.taal))}"><b>${esc(W().naam(x, S.taal))}</b> ${esc(W().naam(x))}</button></li>`).join('')}</ul>` : ''}
    <button class="knop" data-zeg="${esc(n)}">Luister</button>
    ${V().maat === id ? '<p class="tip">Staat op je startscherm</p>' : `<button class="knop" data-maat="${id}">Zet op mijn startscherm</button>`}
    ${sp ? '' : `<button class="knop hoofd" data-speciaal="${id}" ${S.punten < PRIJS_SPECIAAL ? 'disabled' : ''}>Maak ${W().speciaal.toLowerCase()} (${PRIJS_SPECIAAL} punten)</button>${S.punten < PRIJS_SPECIAAL ? `<p class="tip">Nog ${PRIJS_SPECIAAL - S.punten} punten te gaan</p>` : ''}`}${sluitknop}`;
  if (!venster.open) venster.showModal();
}
function kies() {
  venster.innerHTML = `<h2>Wat wil je openen?</h2><div class="keuzes een">${W().groepen.filter((g) => !V().open.includes(g.id)).map((g) => `<button class="knop keuze" data-open="${g.id}"><span>${esc(g.naam)}</span><small>${esc(g.sub)}</small></button>`).join('')}</div>${sluitknop}`;
  if (!venster.open) venster.showModal();
}

/* Woorden */
const spiekbrief = () => !woorden[S.taal].spiekbrief ? '' : `<details class="paneel spiek"><summary><b>Spiekbriefje</b></summary>${woorden[S.taal].spiekbrief.map((r) => `<section><h3>${esc(r.titel)}</h3><p>${esc(r.uitleg)}</p><ul class="lijst">${r.rijen.map(([t, n, g]) => `<li><button data-zeg="${esc(t)}"><b class="${g ? 'g-' + g : ''}">${esc(t)}</b><span>${esc(n)}</span></button></li>`).join('')}</ul></section>`).join('')}</details>`;
function woordenScherm() {
  toon(`<h1>Mijn woorden</h1><a class="knop hoofd" href="#overzicht">Hoe ver sta ik?</a><p class="uitleg">${S.stil ? 'Het geluid staat uit.' : 'Tik op een woord om het te horen.'}</p><div class="legende">${woorden[S.taal].lijsten.some((l) => l.kaarten.some((k) => k.g)) ? '<span class="g-m">mannelijk</span><span class="g-v">vrouwelijk</span>' : ''}<span class="g-w">werkwoord</span></div>${spiekbrief()}${woorden[S.taal].lijsten.map((l) => {
    const ken = l.kaarten.filter((k) => vak(k) >= 3).length;
    return `<details class="paneel" ${woorden[S.taal].lijsten.length < 3 ? 'open' : ''}><summary><div class="rij"><b>${esc(l.naam)}</b><span>${ken} / ${l.kaarten.length} gekend</span></div>${balk(ken, l.kaarten.length)}</summary><ul class="lijst">${l.kaarten.map((k) => `<li><button data-zeg="${esc(k.t)}"><b class="${k.soort === 'werkwoord' ? 'g-w' : k.g ? 'g-' + k.g : ''}">${esc(k.t)}${k.soort === 'adjectief' ? `, ${esc(k.v)}` : ''}</b><span>${esc(k.nl)}</span><i class="${vak(k) >= 3 ? 'vol' : vak(k) ? 'half' : ''}" role="img" aria-label="${vak(k) >= 3 ? 'gekend' : vak(k) ? 'bezig' : 'nieuw'}"></i></button></li>`).join('')}</ul></details>`;
  }).join('')}<button class="knop" data-doe="ouders">Voor mama en papa</button>`, 'woorden');
}

/* Overzicht */
const graad = (k) => (vak(k) >= 3 ? 'gekend' : vak(k) ? 'bezig' : 'nieuw');
const bol = (k) => `<i class="${{ gekend: 'vol', bezig: 'half', nieuw: '' }[graad(k)]}" role="img" aria-label="${graad(k)}"></i>`;
const tel = (ks) => ks.reduce((n, k) => { n[graad(k)]++; return n; }, { gekend: 0, bezig: 0, nieuw: 0 });
function cijfers() {
  const lijsten = woorden[S.taal].lijsten, kaarten = lijsten.flatMap((l) => l.kaarten);
  const dagen = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const [goed, tot] = S.dagen[S.taal]?.[dagSleutel(d)] ?? [0, 0]; return { naam: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()], goed: +goed, tot: +tot }; });
  const van = (f) => kaarten.filter(f).flatMap(vormen);
  const grammatica = [
    ['Werkwoordsvormen', van((k) => k.vervoeging)],
    ['Meervouden', van((k) => k.meervoud)],
    ['Vrouwelijke vormen', van((k) => k.soort === 'adjectief')],
    ['Zinnen en vragen', kaarten.filter((k) => k.soort === 'zin')],
  ].filter(([, ks]) => ks.length);
  const lid = S.gram[S.taal] ?? [];
  return {
    lijsten, kaarten, dagen, grammatica, tot: tel(kaarten),
    week: { dagen: dagen.filter((d) => d.tot).length, tot: dagen.reduce((n, d) => n + d.tot, 0), goed: dagen.reduce((n, d) => n + d.goed, 0) },
    lidwoord: kaarten.some((k) => k.g) ? (lid.length ? `${lid.filter(Boolean).length} van de laatste ${lid.length} juist` : 'nog niet geoefend') : null,
    lastig: moeilijk().sort((a, b) => S.kaarten[sl(b.t)].f - S.kaarten[sl(a.t)].f).slice(0, 8),
  };
}
const meervoud = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const weekTekst = (w) => (w.tot ? `${meervoud(w.dagen, 'dag', 'dagen')} geoefend, ${w.goed} van de ${meervoud(w.tot, 'vraag', 'vragen')} juist` : 'Nog niets geoefend in de laatste 7 dagen');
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
    <a class="knop" href="#woorden">Bekijk alle woorden</a><button class="knop" data-doe="deel">Deel een samenvatting</button><button class="knop" data-doe="druk">Druk de woordenlijst af</button><p class="uitleg" role="status" id="melding"></p>`, 'woorden');
}
function samenvatting() {
  const c = cijfers();
  return [`Woordenvanger ${T().naam}, ${new Date().toLocaleDateString('nl-BE')}`, '', `Woorden en zinnetjes: ${c.tot.gekend} gekend, ${c.tot.bezig} bezig, ${c.tot.nieuw} nieuw`, `Laatste 7 dagen: ${weekTekst(c.week)}`, '',
    'Grammatica (gekend):', ...(c.lidwoord ? [`- Un of une: ${c.lidwoord}`] : []), ...c.grammatica.map(([n, ks]) => `- ${n}: ${tel(ks).gekend} / ${ks.length}`), '',
    'Lijsten (gekend):', ...c.lijsten.map((l) => `- ${l.naam}: ${tel(l.kaarten).gekend} / ${l.kaarten.length}`),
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

function ouders(melding = '') {
  venster.innerHTML = `<h2>Voor mama en papa</h2><label class="vink"><input type="checkbox" data-zet="typen" ${S.typen ? 'checked' : ''}> Gekende woorden laten typen</label><label class="vink"><input type="checkbox" data-zet="geluid" ${S.geluid ? 'checked' : ''}> Piepjes bij juist en fout</label>
    <h3>Reservecode</h3><p>Zijn voortgang staat enkel op deze telefoon. Bewaar deze code af en toe ergens anders, bijvoorbeeld in een mailtje.</p><button class="knop" data-doe="kopieer">Kopieer reservecode</button>
    <label class="veld">Code terugzetten<textarea rows="3" id="code" placeholder="Plak hier de code"></textarea></label><button class="knop" data-doe="herstel">Terugzetten</button><p role="status"><b>${esc(melding)}</b></p>${sluitknop}`;
  if (!venster.open) venster.showModal();
}
const inpakken = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S))));
const uitpakken = (c) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s/g, '')), (x) => x.charCodeAt(0))));

/* ---------- Sturen ---------- */
function route() {
  if (venster.open) venster.close();
  if (!S.wereld) return kiesWereld();
  const scherm = { oefen, fouten, bonus, album, woorden: woordenScherm, overzicht }[location.hash.slice(1)] ?? thuis;
  scherm();
}
const doe = {
  wissel() { S.wereld = S.wereld === 'poke' ? 'mc' : 'poke'; bewaar(); if (['#oefen', '#fouten', '#bonus'].includes(location.hash)) location.hash = ''; else route(); },
  draai: toonNieuw, kies, ouders, bonus,
  verder() { if (location.hash !== `#${ronde}`) location.hash = ronde; else route(); },
  stil() { zetStil(!S.stil); }, deel, druk,
  sluit() { venster.close(); },
  async kopieer() { try { await navigator.clipboard.writeText(inpakken()); ouders('Gekopieerd!'); } catch { ouders('Kopiëren lukt niet. De code staat in het vak hieronder.'); $('#code').value = inpakken(); } },
  herstel() {
    let o; try { o = uitpakken($('#code').value); } catch { /* ongeldig */ }
    if (!geldig(o)) return ouders('Deze code klopt niet. Er is niets veranderd.');
    if (!confirm('De voortgang op deze telefoon wordt vervangen. Doorgaan?')) return;
    S = { ...LEEG(), ...o }; if (!talen.some((t) => t.id === S.taal)) S.taal = talen[0].id; bewaar(); location.reload();
  },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-zeg],[data-antwoord],[data-bonus],[data-item],[data-maat],[data-speciaal],[data-open],[data-tab],[data-toets],[data-taal],[data-wereld]:not(html),[data-doe]');
  if (!el) return; const d = el.dataset;
  if (d.zeg) spreek(d.zeg);
  else if (d.antwoord) antwoord(d.antwoord === vraag.juist, null, d.antwoord === vraag.juist ? null : d.antwoord);
  else if (d.bonus) bonusAntwoord(d.bonus);
  else if (d.item) item(d.item);
  else if (d.maat) { V().maat = d.maat; bewaar(); item(d.maat); }
  else if (d.speciaal) { if (S.punten >= PRIJS_SPECIAAL) { S.punten -= PRIJS_SPECIAAL; V().van[d.speciaal] = 2; bewaar(); piep(FEEST); route(); item(d.speciaal); } }
  else if (d.open) { if (magKiezen()) { V().open.push(d.open); tab[S.wereld] = d.open; volgende = null; bewaar(); piep(FEEST); venster.close(); if (location.hash === '#album') album(); else location.hash = 'album'; } }
  else if (d.tab) { tab[S.wereld] = d.tab; album(); }
  else if (d.toets) { const i = $('.typ input'); i.setRangeText(d.toets, i.selectionStart, i.selectionEnd, 'end'); i.focus(); }
  else if (d.taal) laadTaal(d.taal).then(() => { S.taal = d.taal; laatste = []; bewaar(); route(); }, () => alert('Deze taal kan nu niet geladen worden. Is er internet?'));
  else if (d.wereld) { S.wereld = d.wereld; bewaar(); navigator.storage?.persist?.(); route(); }
  else if (d.doe) { e.preventDefault(); doe[d.doe](); }
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.doe === 'draai') { e.preventDefault(); toonNieuw(); } });
document.addEventListener('submit', (e) => {
  e.preventDefault(); const a = e.target.a.value; if (!a.trim() || vraag.klaar) return;
  const r = beoordeel(a, vraag.k);
  if (r.bijna && !vraag.kans++) { $('.hint').textContent = r.bijna; return; }
  antwoord(!!r.goed, r.tip, r.goed ? null : a.trim());
});
document.addEventListener('change', (e) => {
  const z = e.target.dataset.zet; if (!z) return;
  if (z === 'lijst') S.lijst[S.taal] = e.target.value;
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

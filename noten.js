// Muzieknoten leren: sol- en fasleutel. Een noot is "do4": naam + octaaf (do4 = centrale do).
const NAMEN = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
const KLEUR = { do: '#2e9e44', re: '#5cc3f2', mi: '#ffd21f', fa: '#d92b2b', sol: '#1f3d99', la: '#f58a1f', si: '#8439b5' };
const DONKER = ['do', 'fa', 'sol', 'si']; // witte tekst op deze kleuren
// onder = onderste lijn van de balk; stappen = welke noten er telkens bij komen
const SLEUTEL = {
  sol: { naam: 'Solsleutel', onder: 'mi4', laag: 'do4', hoog: 'la5', stappen: [['do4', 're4', 'mi4'], ['fa4', 'sol4'], ['la4', 'si4'], ['do5', 're5'], ['mi5', 'fa5'], ['sol5', 'la5']], tip: 'De krul van de solsleutel draait rond de lijn van sol.' },
  fa: { naam: 'Fasleutel', onder: 'sol2', laag: 'mi2', hoog: 'do4', stappen: [['do3', 're3', 'mi3'], ['fa3', 'sol3'], ['la3', 'si3', 'do4'], ['si2', 'la2'], ['sol2', 'fa2', 'mi2']], tip: 'De twee puntjes van de fasleutel staan rond de lijn van fa.' },
};
// Een noot heeft een niveau van 0 tot 8: eerst kleur op noot en knoppen, dan enkel op de noot, dan zwart
const ENKEL_NOOT = 2, ZWART = 4, GEKEND = 6, MAX = 8;

// Snelheidsronde: open vanaf stap 2; een medaille geeft één keer punten, per sleutel en per speelwijze
const RACE = { duur: 60, stap: 2, medailles: [{ id: 'brons', naam: 'Brons', nodig: 10, punten: 50 }, { id: 'zilver', naam: 'Zilver', nodig: 20, punten: 100 }, { id: 'goud', naam: 'Goud', nodig: 30, punten: 200 }], perNoot: 2, straf: 800 };

const naamVan = (n) => n.slice(0, -1);
const graad = (n) => +n.slice(-1) * 7 + NAMEN.indexOf(naamVan(n));
const nootVan = (g) => NAMEN[g % 7] + Math.floor(g / 7);
const hoogte = (s, n) => 40 - 5 * (graad(n) - graad(SLEUTEL[s].onder)); // y op de tekening
export const LEEG_NOTEN = () => ({ sleutel: 'sol', kleur: 'vanzelf', sol: { stap: 1, n: {} }, fa: { stap: 1, n: {} } });

export function maakNoten({ staat, toon, teller, nogBonus, klink, beloon, geef, esc, $, willekeurig }) {
  const N = () => staat(), D = () => N()[N().sleutel], SL = () => SLEUTEL[N().sleutel];
  const open = () => SL().stappen.slice(0, D().stap).flat();
  const niv = (n) => D().n[n] ?? 0;
  // 0 = kleur op noot en knoppen, 1 = enkel op de noot, 2 = zwart
  const fase = (n) => ({ altijd: 0, nooit: 2 })[N().kleur] ?? (niv(n) < ENKEL_NOOT ? 0 : niv(n) < ZWART ? 1 : 2);

  const solTekening = '<path d="M12.5 33.5C8 31 8 24 13.5 22.5C20 21 24 27 22.5 33C20.500 41 8 42.500 3.500 35C-1 26 6 18 12 11C17 5 19 0 17.500 -6C16.500 -11 13.500 -11 11.500 -6C10 -2 10.500 4 11.500 10L16 45C17 53 10 56 6.500 51.500" fill="none" stroke="#1d2433" stroke-width="2.600" stroke-linecap="round"/><circle cx="8" cy="50" r="3.200" fill="#1d2433"/>';
  const faTekening = '<path d="M3 11C2 3 8 -1 14 0C22 1 24 9 21.500 17C19 26 11 32 2 36" fill="none" stroke="#1d2433" stroke-width="3" stroke-linecap="round"/><circle cx="6" cy="10" r="3.800" fill="#1d2433"/><circle cx="28" cy="5" r="2" fill="#1d2433"/><circle cx="28" cy="15" r="2" fill="#1d2433"/>';
  const tekenNoot = (n, x, kleur, extra = '') => {
    const y = hoogte(N().sleutel, n), op = y > 20, hulp = [];
    for (let h = 50; h <= y; h += 10) hulp.push(h); for (let h = -10; h >= y; h -= 10) hulp.push(h);
    return `<g ${extra}>${hulp.map((h) => `<path d="M${x - 11} ${h}h22" stroke="#1d2433" stroke-width="1"/>`).join('')}<path d="M${op ? x + 5.8 : x - 5.8} ${y}v${op ? -32 : 32}" stroke="#1d2433" stroke-width="1.500"/><ellipse cx="${x}" cy="${y}" rx="6.600" ry="4.700" transform="rotate(-20 ${x} ${y})" fill="${kleur}" stroke="#1d2433" stroke-width="1"/></g>`;
  };
  const inkt = (n, f = fase(n)) => (f < 2 ? KLEUR[naamVan(n)] : '#1d2433');
  const balk = (breed, inhoud, label, extra = '') => `<svg class="notenbalk" viewBox="0 -24 ${breed} 96" role="img" aria-label="${esc(label)}" ${extra}>${[0, 10, 20, 30, 40].map((y) => `<path d="M0 ${y}h${breed}" stroke="#1d2433" stroke-width="1"/>`).join('')}<g transform="translate(5 0)">${N().sleutel === 'sol' ? solTekening : faTekening}</g>${inhoud}</svg>`;
  const plek = (n) => {
    const y = hoogte(N().sleutel, n);
    if (y > 45 || y < -5) return `op een hulplijn ${y > 0 ? 'onder' : 'boven'} de balk`;
    if (y === 45 || y === -5) return `net ${y > 0 ? 'onder' : 'boven'} de balk`;
    const l = (40 - y) / 10 + 1;
    return y % 10 ? `tussen lijn ${Math.floor(l)} en ${Math.ceil(l)}` : `op lijn ${l}`;
  };
  const som = (ns) => { const x = [...new Set(ns.map(naamVan))]; return x.length > 1 ? `${x.slice(0, -1).join(', ')} en ${x.at(-1)}` : x[0]; };

  // Klavier met alle open noten: minstens één octaaf, van do tot do
  const bereik = () => { const g = open().map(graad), [a, b] = N().sleutel === 'sol' ? ['do4', 'do5'] : ['do3', 'do4']; return [Math.min(graad(a), ...g), Math.max(graad(b), ...g)]; };
  function klavier({ namen = () => false, licht } = {}) {
    const [a, b] = bereik(), wit = Array.from({ length: b - a + 1 }, (_, i) => nootVan(a + i));
    return `<div class="piano" role="group" aria-label="Piano">${wit.map((n) => { const naam = naamVan(n); return `<button class="wit" data-piano="${n}" aria-label="${naam}${n === 'do4' ? ', centrale do' : ''}" ${n === licht ? `style="${stijl(naam)}"` : ''}>${n === 'do4' ? '<i></i>' : ''}${namen(n) ? `<span style="${stijl(naam)}">${naam}</span>` : ''}</button>`; }).join('')}${wit.slice(0, -1).map((n, i) => ['mi', 'si'].includes(naamVan(n)) ? '' : `<button class="zwart" data-piano="${naamVan(n)}#${n.slice(-1)}" aria-label="${naamVan(n)} kruis" style="left:${(100 * (i + 1)) / wit.length}%;width:${62 / wit.length}%"></button>`).join('')}</div>`;
  }
  const isZwart = (n) => n.includes('#');

  function overzicht() {
    vrij = true; v = null; r = null;
    const ns = [...open()].sort((a, b) => graad(a) - graad(b)), straks = SL().stappen[D().stap], klaar = ns.filter((n) => niv(n) >= GEKEND).length, af = Math.max(22, 200 / ns.length), breed = 46 + af * ns.length;
    toon(`<h1>Muzieknoten</h1>
      <div class="talen" role="group" aria-label="Sleutel">${Object.entries(SLEUTEL).map(([id, s]) => `<button data-sleutel="${id}" aria-pressed="${id === N().sleutel}">${s.naam}</button>`).join('')}</div>
      <a class="knop hoofd" href="#notenspel">Speel met de noten</a>
      <section class="paneel"><h3>Jouw noten</h3><p>Tik op een noot om ze te horen.</p>
        ${balk(breed, ns.map((n, i) => { const x = 46 + af * (i + 0.5); return `${tekenNoot(n, x, inkt(n))}<text x="${x}" y="69" text-anchor="middle">${naamVan(n)}</text><rect x="${x - af / 2}" y="-24" width="${af}" height="96" fill="transparent" data-klink="${n}"/>`; }).join(''), `Notenbalk met ${som(ns)}`)}
        <div class="rij"><b>Gekend</b><span>${klaar} / ${ns.length}</span></div><div class="balk"><b style="width:${(100 * klaar) / ns.length}%"></b></div>
        ${straks ? `<p>Ken je deze noten, dan ${straks.length > 1 ? 'komen' : 'komt'} ${som(straks)} erbij.</p><button class="knop klein" data-doe="meerNoten">Ik ken ze al: geef er meer</button>` : '<p>Je hebt alle noten van deze sleutel!</p>'}</section>
      <section class="paneel"><h3>Piano</h3><p>Speel maar! Je ziet op de balk wat je speelt. Het puntje is de centrale do.</p><div class="vrij">${vrijeBalk()}</div>${klavier({ namen: (n) => fase(n) < 2 || !open().includes(n) })}</section>
      <section class="paneel"><h3>Snelheidsronde</h3>${D().stap >= RACE.stap ? `<p>Hoeveel noten ken jij in één minuut?</p><a class="knop" href="#notenrace">Naar de snelheidsronde</a>` : '<p>Gaat open als je 5 noten hebt.</p>'}</section>
      <section class="paneel"><h3>De kleuren</h3><div class="nootnamen">${NAMEN.map((n) => `<span class="nootkleur" style="${stijl(n)}">${n}</span>`).join('')}</div><p>Ken je een noot wat beter, dan wordt ze zwart.</p>
        <label class="veld">Kleuren tonen<select data-nootkleur>${[['vanzelf', 'Tot ik de noot ken'], ['altijd', 'Altijd'], ['nooit', 'Nooit']].map(([w, t]) => `<option value="${w}" ${w === N().kleur ? 'selected' : ''}>${t}</option>`).join('')}</select></label></section>
      <section class="paneel spiek"><h3>Weetje</h3><p>${SL().tip}</p></section>`);
  }
  const vrijeBalk = (n) => balk(130, n ? tekenNoot(n, 82, KLEUR[naamVan(n)]) + `<text x="112" y="24" text-anchor="middle">${naamVan(n)}</text>` : '', n ? `${naamVan(n)} staat ${plek(n)}` : 'Lege notenbalk');
  const stijl = (n) => `background:${KLEUR[n]};color:${DONKER.includes(n) ? '#fff' : '#1d2433'}`;

  let v, vorige = [], vrij = false, r = null;
  function spel() {
    const ns = open(), vers = ns.filter((n) => !vorige.includes(n)), pool = vers.length ? vers : ns;
    // Minder gekende noten komen vaker
    vrij = false; r = null;
    const zak = pool.flatMap((n) => Array(MAX + 1 - niv(n)).fill(n)), n = willekeurig(zak);
    vorige = [...vorige, n].slice(-Math.min(2, ns.length - 1));
    const kans = Math.random(), soort = kans < 0.35 ? 'piano' : niv(n) && kans < 0.65 ? 'zet' : 'naam';
    v = { n, soort, zet: soort === 'zet', f: fase(n), nieuw: !niv(n), gekozen: null, klaar: false };
    teken();
  }
  function teken() {
    const { n, zet, f } = v, naam = naamVan(n);
    const namen = NAMEN.filter((x) => open().some((o) => naamVan(o) === x));
    const keus = v.gekozen && tekenNoot(v.gekozen, 82, f === 0 ? KLEUR[naamVan(v.gekozen)] : '#8a93a3');
    toon(`${teller()}<section class="paneel"><p class="label">${zet ? 'Zet deze noot op de balk' : v.soort === 'piano' ? 'Speel deze noot op de piano' : 'Welke noot is dit?'}</p>
      ${zet ? `<p class="groot-woord"><span class="nootkleur" ${f < 2 ? `style="${stijl(naam)}"` : ''}>${naam}</span></p>` : ''}
      ${balk(130, zet ? keus ?? '' : tekenNoot(n, 82, inkt(n, f)), zet ? `Lege notenbalk${v.gekozen ? `, jouw noot staat ${plek(v.gekozen)}` : ''}` : `Een noot ${plek(n)}`, zet ? 'data-balk' : '')}
      ${zet ? '<p class="tip">Tik op de balk waar de noot moet staan.</p>' : v.nieuw && f === 0 ? '<p class="tip">Kijk naar de kleur en naar de plaats op de balk.</p>' : ''}</section>
      <div class="onder">${zet ? `<div class="duo"><button class="knop" data-schuif="1">Hoger</button><button class="knop" data-schuif="-1">Lager</button></div><button class="knop hoofd" data-doe="zetNoot" ${v.gekozen ? '' : 'disabled'}>Controleer</button>`
        : v.soort === 'piano' ? `${klavier({ namen: () => f === 0 })}<p class="hint" role="status"></p>`
        : `<div class="nootnamen">${namen.map((x) => `<button class="knop keuze" data-noot="${x}" ${f === 0 ? `style="${stijl(x)}"` : ''}>${x}</button>`).join('')}</div>`}</div>`);
  }
  function klaar(goed, koos) {
    if (v.klaar) return; v.klaar = true;
    const { n, zet, soort } = v, oud = niv(n), d = D();
    d.n[n] = goed ? Math.min(MAX, oud + 1) : Math.max(0, oud - 2);
    const erbij = open().every((x) => niv(x) >= GEKEND) ? SL().stappen[d.stap] : null;
    if (erbij) d.stap++;
    beloon(goed, soort); if (soort !== 'piano' || !goed) klink(n);
    const fout = zet && !goed ? tekenNoot(v.gekozen, 62, '#fff', 'opacity=".55"') : '';
    const uit = goed && zet ? v.gekozen : n, zwart = goed && oud < ZWART && niv(n) >= ZWART && N().kleur === 'vanzelf';
    toon(`${teller()}<section class="paneel"><p class="groot-woord"><span class="nootkleur" style="${stijl(naamVan(n))}">${naamVan(n)}</span></p>
      ${balk(130, fout + tekenNoot(uit, fout ? 95 : 82, KLEUR[naamVan(n)]), `${naamVan(n)} staat ${plek(uit)}`)}<p>${naamVan(n)} staat ${plek(uit)}.</p>${soort === 'piano' ? `<div class="kort">${klavier({ licht: n })}</div>` : `<button class="knop klein" data-klink="${uit}">Luister</button>`}</section>
      <div class="onder"><p class="oordeel ${goed ? 'ok' : 'nok'}" role="status">${goed ? willekeurig(['Juist!', 'Goed gezien!', 'Knap!', 'Ja, dat is hem!']) : `Jij koos ${koos}. Deze noot komt straks terug.`}${zwart ? ` Je kent ${naamVan(n)} al goed: ze wordt nu zwart.` : ''}</p>
      ${erbij ? `<p class="oordeel ok">Nieuwe noten: ${som(erbij)}!</p>` : ''}<button class="knop hoofd" data-doe="verder">${nogBonus() ? 'Verder' : 'Naar de bonus'}</button></div>`);
    $('.onder .hoofd').focus({ preventScroll: true });
  }
  /* Snelheidsronde */
  const KEUS = { naam: 'Namen kiezen', piano: 'Op de piano' }, sleutelRace = (w) => `${N().sleutel}-${w}`;
  const records = () => (N().race ??= {});
  const medaille = (n) => RACE.medailles.findLast((m) => n >= m.nodig);
  function race() {
    r = null; v = null; vrij = false;
    if (D().stap < RACE.stap) return void (location.hash = 'noten');
    toon(`<h1>Snelheidsronde</h1><p class="uitleg">${SL().naam}: zo veel mogelijk noten in één minuut. Je speelt alleen tegen je eigen record.</p>
      ${Object.entries(KEUS).map(([w, t]) => { const x = records()[sleutelRace(w)], m = x && medaille(x.best); return `<section class="paneel"><div class="rij"><b>${t}</b><span>${x ? `Record: ${+x.best}` : 'Nog geen record'}</span></div>${m ? `<p><span class="medaille ${m.id}"></span> ${m.naam}</p>` : ''}<button class="knop hoofd" data-race="${w}">Start</button></section>`; }).join('')}
      <section class="paneel"><h3>Medailles</h3>${RACE.medailles.map((m) => `<div class="rij"><b><span class="medaille ${m.id}"></span> ${m.naam}</b><span>${m.nodig} noten: +${m.punten}</span></div>`).join('')}<p>Je krijgt de punten van een medaille één keer. Elke juiste noot geeft ook ${RACE.perNoot} punten.</p></section>
      <a class="knop" href="#noten">Terug naar de noten</a>`);
  }
  function startRace(wijze) {
    const nu = (r = { wijze, goed: 0, fout: 0, eind: Date.now() + RACE.duur * 1000, slot: 0 });
    volgendeRace();
    const klok = setInterval(() => {
      if (r !== nu || location.hash !== '#notenrace') { if (r === nu) r = null; return clearInterval(klok); }
      const over = nu.eind - Date.now();
      if (over <= 0) { clearInterval(klok); return eindeRace(); }
      const b = $('.raceklok b'); if (b) { b.style.width = `${over / RACE.duur / 10}%`; $('.racetijd').textContent = `${Math.ceil(over / 1000)} s`; }
    }, 200);
  }
  function volgendeRace() {
    r.n = willekeurig(open().filter((n) => n !== r.n));
    const f = Math.max(1, fase(r.n)), over = r.eind - Date.now(), namen = NAMEN.filter((x) => open().some((o) => naamVan(o) === x));
    toon(`<div class="rij"><b>${r.goed} juist</b><span class="racetijd">${Math.ceil(over / 1000)} s</span></div><div class="balk raceklok"><b style="width:${over / RACE.duur / 10}%"></b></div>
      <section class="paneel">${balk(130, tekenNoot(r.n, 82, inkt(r.n, f)), `Een noot ${plek(r.n)}`)}</section>
      <div class="onder">${r.wijze === 'piano' ? klavier() : `<div class="nootnamen">${namen.map((x) => `<button class="knop keuze" data-noot="${x}">${x}</button>`).join('')}</div>`}</div>`);
  }
  function raceAntwoord(x, el) {
    if (Date.now() < r.slot) return;
    if (x === (r.wijze === 'piano' ? r.n : naamVan(r.n))) { r.goed++; if (r.wijze !== 'piano') klink(r.n); return volgendeRace(); }
    r.fout++; r.slot = Date.now() + RACE.straf; el?.classList.add('mis'); setTimeout(() => el?.classList.remove('mis'), RACE.straf); // even wachten na een fout, zodat gokken niet loont
  }
  function eindeRace() {
    const { goed, fout, wijze } = r, k = sleutelRace(wijze), oud = records()[k]; r = null;
    const had = oud?.best ?? 0, nieuw = RACE.medailles.filter((m) => goed >= m.nodig && had < m.nodig), m = medaille(goed), punten = goed * RACE.perNoot + nieuw.reduce((n, x) => n + x.punten, 0);
    records()[k] = { best: Math.max(had, goed) }; geef(punten, nieuw.length > 0 || goed > had);
    const straks = RACE.medailles.find((x) => x.nodig > Math.max(had, goed));
    toon(`<h1>${goed > had ? 'Nieuw record!' : 'Tijd is om!'}</h1><section class="paneel midden">${m ? `<span class="medaille groot ${m.id}"></span><p><b>${m.naam}</b></p>` : ''}<p class="groot-woord">${goed} juist</p><p>${fout ? `${fout} keer mis. ` : ''}Jouw record: ${Math.max(had, goed)}</p><p><b>+${punten} punten</b></p>${nieuw.length ? `<p>Nieuw: ${nieuw.map((x) => x.naam.toLowerCase()).join(' en ')}</p>` : ''}${straks ? `<p>Nog ${straks.nodig - Math.max(had, goed)} meer voor ${straks.naam.toLowerCase()}.</p>` : ''}</section>
      <button class="knop hoofd" data-race="${wijze}">Nog een keer</button><button class="knop" data-race="${wijze === 'piano' ? 'naam' : 'piano'}">${KEUS[wijze === 'piano' ? 'naam' : 'piano']}</button><a class="knop" href="#noten">Terug naar de noten</a>`);
  }
  function piano(n, el) { // een toets van het klavier
    if (r) { if (Date.now() >= r.slot) { klink(n); raceAntwoord(n, el); } return; }
    klink(n);
    if (vrij) { el.classList.add('aan'); setTimeout(() => el.classList.remove('aan'), 250); const b = $('.vrij'); if (b && !isZwart(n)) b.innerHTML = vrijeBalk(n); return; }
    if (!v || v.klaar || v.soort !== 'piano') return;
    if (isZwart(n)) { $('.hint').textContent = 'Zoek een witte toets. De zwarte toetsen komen later.'; return; }
    if (n !== v.n && naamVan(n) === naamVan(v.n) && !v.kans) { v.kans = true; $('.hint').textContent = `Bijna! Zoek een andere ${naamVan(n)}.`; return; }
    klaar(n === v.n, naamVan(n) === naamVan(v.n) ? `een andere ${naamVan(n)}` : naamVan(n));
  }

  const klem = (g) => nootVan(Math.max(graad(SL().laag), Math.min(graad(SL().hoog), g)));
  return {
    overzicht, spel, race, startRace, piano,
    antwoord(x, el) { if (r) return raceAntwoord(x, el); klaar(x === naamVan(v.n), x); },
    zetNoot() { if (v?.gekozen) klaar(naamVan(v.gekozen) === naamVan(v.n), naamVan(v.gekozen)); },
    tik(svg, y) { // plaats op het scherm → dichtstbijzijnde lijn of tussenruimte
      if (!v || v.klaar) return; const r = svg.getBoundingClientRect(), op = -24 + (96 * (y - r.top)) / r.height;
      v.gekozen = klem(Math.round((40 - op) / 5) + graad(SL().onder)); teken(); klink(v.gekozen);
    },
    schuif(d) { if (!v || v.klaar) return; v.gekozen = v.gekozen ? klem(graad(v.gekozen) + d) : klem(graad(SL().onder) + 4); teken(); klink(v.gekozen); },
    sleutel(id) { N().sleutel = id; vorige = []; },
    meer() { if (SL().stappen[D().stap]) D().stap++; },
    toonhoogte(n) { const halve = [0, 2, 4, 5, 7, 9, 11][NAMEN.indexOf(naamVan(n).replace('#', ''))] + isZwart(n) + 12 * (+n.slice(-1) + 1); return 440 * 2 ** ((halve - 69) / 12); },
  };
}

// Controleert alle woordenlijsten: node tools/controleer.mjs
import { readFileSync } from 'node:fs';
let fout = 0; const meld = (m) => { fout++; console.error('FOUT: ' + m); };
for (const { id: taal } of JSON.parse(readFileSync('data/talen.json', 'utf8'))) {
  const d = JSON.parse(readFileSync(`data/${taal}.json`, 'utf8')), ids = new Set(), gezien = new Map(); let n = 0;
  for (const l of d.lijsten) {
    if (!l.id || !l.naam || ids.has(l.id)) meld(`lijst zonder (unieke) id of naam: ${l.id}`);
    ids.add(l.id);
    if (d.delen && !d.delen.some((x) => x.id === l.deel)) meld(`lijst ${l.id}: deel ${l.deel} bestaat niet`);
    for (const k of l.kaarten) {
      if (typeof k === 'string') continue; // verwijzing naar een kaart uit een andere lijst
      n++;
      for (const v of k.soort === 'zin' ? ['t', 'nl', 'paar'] : ['t', 'nl', 'zin', 'zinNl']) if (typeof k[v] !== 'string' || !k[v].trim()) meld(`${l.id}: "${k.t}" mist ${v}`);
      if (gezien.has(k.t)) meld(`"${k.t}" staat in ${gezien.get(k.t)} en in ${l.id}`);
      gezien.set(k.t, l.id);
      if (k.g && !["m", "v"].includes(k.g)) meld(`"${k.t}": g moet m of v zijn`);
      if (/^(un|une|le|la) /.test(k.t) && taal === 'fr' && !k.g && k.soort !== 'regel') meld(`"${k.t}" mist g (m of v)`);
      if (k.soort && !['werkwoord', 'adjectief', 'zin', 'regel'].includes(k.soort)) meld(`"${k.t}": onbekende soort ${k.soort}`);
      if (k.meervoud && !(k.meervoud.length === 2 && k.meervoud[0] && k.meervoud[1])) meld(`"${k.t}": meervoud klopt niet`);
      for (const x of [...(k.vervoeging ?? []), ...(k.meervoud ? [k.meervoud] : [])].map((x) => x[0])) { if (gezien.has(x)) meld(`"${x}" komt twee keer voor`); gezien.set(x, l.id); }
      for (const [t, , gat] of k.vervoeging ?? []) if (gat && k.soort === 'regel') { const stuk = t.match(/^(?:de l'|de la |[^\s']+'|à l'|à la |\S+ )/)[0].trim(); if (gat.split('___').length !== 2 || !gat.replace('___', stuk).toLowerCase().includes(t.toLowerCase())) meld(`"${t}": invulzin "${gat}" klopt niet`); } else if (gat) { const wie = t.match(/^(?:[^\s']+'|\S+\s)/)?.[0] ?? '?'; if (gat.split('___').length !== 2 || !gat.toLowerCase().startsWith(wie.toLowerCase() + '___')) meld(`"${t}": invulzin "${gat}" klopt niet`); }
      if (k.soort === 'adjectief' && !k.v) meld(`"${k.t}" mist v (vrouwelijke vorm)`);
      if (k.soort === 'werkwoord' && k.vervoeging && !(k.vervoeging.length && k.vervoeging.every((x) => [2, 4].includes(x.length) && x.every(Boolean)))) meld(`"${k.t}": vervoeging klopt niet`);
    }
  }
  const eigen = d.lijsten.flatMap((l) => l.kaarten).filter((k) => typeof k !== 'string'), ts = new Set(eigen.map((k) => k.t));
  for (const l of d.lijsten) for (const k of l.kaarten) if (typeof k === 'string' && !ts.has(k)) meld(`${l.id}: verwijzing "${k}" bestaat niet`);
  for (const r of d.spiekbrief ?? []) for (const x of r.deel ?? []) if (!d.delen.some((y) => y.id === x)) meld(`spiekbrief ${r.titel}: deel ${x} bestaat niet`);
  for (const k of eigen) if (k.paar && !gezien.has(k.paar)) meld(`"${k.t}": paar "${k.paar}" bestaat niet`);
  const nls = new Map(); for (const k of eigen) { if (nls.has(k.nl)) meld(`zelfde vertaling "${k.nl}" bij "${nls.get(k.nl)}" en "${k.t}"`); nls.set(k.nl, k.t); }
  console.log(`${taal}: ${d.lijsten.length} lijsten, ${n} kaarten`);
}
process.exit(fout ? 1 : 0);

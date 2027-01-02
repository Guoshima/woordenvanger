# Woordenvanger

Oefen-app Frans en Engels (statische website, geen build) voor een kind dat net begint. Twee werelden: Pokémon en Minecraft. Gebruikers spreken Nederlands (Vlaanderen).

## Woordjes toevoegen (meestal vanaf een foto van het boekje)
1. Zet ze in `data/fr.json`, standaard als nieuwe lijst per bladzijde (`id` uniek, `naam` kort en herkenbaar).
2. Neem lidwoord, vertaling en voorbeeldzin over uit het boek en vertaal de zin in `zinNl`.
   - Zelfstandig naamwoord: `"g": "m"` of `"v"` (boek: blauw = mannelijk, groen = vrouwelijk).
   - Werkwoord (rood): `"soort": "werkwoord"` + `vervoeging` als `[["j'ai", "ik heb", "J'___ un frère.", "Ik heb een broer."], ...]`. De laatste twee (invulzin met `___` en vertaling) zijn optioneel: daarmee kiest hij de juiste vorm in een zin.
   - Adjectief: `"soort": "adjectief"` + `"v"` = vrouwelijke vorm.
   - `"habiter (à)"` en `"voici / voilà"` mogen zo: de app aanvaardt elke variant.
   - Optioneel: `klank` (uitspraaktip op de achterkant), `direct: true` bij een werkwoord (vormen meteen oefenen), `soort: "zin"` + `paar` (mededeling/vraag, altijd meerkeuze). Grammaticaregels staan in `spiekbrief`.
   - Lijsten staan in de volgorde waarin nieuwe woorden komen. Elke vertaling (`nl`) moet uniek zijn.
3. Verander nooit de `t` van een bestaande kaart zonder reden: de voortgang hangt eraan vast.
4. Draai `node tools/controleer.mjs`, publiceer (push) en toon de ouder wat je gelezen hebt. Publiceer pas na overleg als een foto onduidelijk is.

Engels (`data/en.json`) werkt hetzelfde, zonder `g` en zonder `soort: adjectief`. Meervoud: `"meervoud": ["mice", "muizen"]`. Vervoegingen en meervouden moeten uniek zijn binnen een taal (dus "you are" maar één keer).

## Nog een taal toevoegen
Regel in `data/talen.json` + `data/en.json` in hetzelfde formaat + dat bestand in `BASIS` in `sw.js`. Het taalmenu verschijnt vanzelf bij twee talen.

## Verder
- Spelregels (5 juist per bonus, 50% voor een nieuwe generatie, prijzen) staan bovenaan `app.js`.
- Gekende woorden worden soms omgekeerd of als luistervraag gevraagd (`TERUG`); die vragen tellen voor de bonus maar verhogen het vakje niet. `S.stil` = alles stil, `S.geluid` = piepjes.
- Per kaart: `b` vakje, `d` wanneer terug, `m` nog zo vaak juist tot niet meer moeilijk, `f` fouten. `S.dagen` en `S.gram` voeden het overzicht (`#overzicht`); foutenronde is `#fouten`.
- Vraagsoorten staan in `stel()`: ook `invul` (typen vanaf vakje 3) en `bouw` (voorbeeldzin van 3 tot 8 woorden in volgorde leggen, zie `zinDelen`). Toets (`#toets`) verandert geen vakjes, enkel `m`/`f` bij fouten. Winkel (`#winkel`): artikelen in `WINKEL`, hulp bij de bonus in `PRIJS`.
- Afgesproken met de ouder: een weekdoel mag enkel een extraatje zijn, nooit druk of straf. Uitspraak later.
- Pokémon-info (types, stats, 4 aanvallen, evolutie): `data/pokemon-info.json`, gemaakt met `tools/maak-pokemon-info.mjs`. `van[id]`: 1 gewoon, 2 shiny getoond, 3 heeft shiny maar toont gewone.
- Idee van de ouder, nog NIET bouwen: een gevecht met Pokémon waarbij je eerst een taalvraag juist moet hebben voor je mag aanvallen. De ouder werkt dit eerst zelf verder uit.
- Recepten of generaties: pas `tools/maak-beloningen.mjs` aan en draai het. Afbeeldingen worden van GitHub geladen (PokeAPI, InventivetalentDev), niet meegeleverd.
- Voortgang staat enkel in localStorage op de telefoon. Houd het formaat van `S` in `app.js` achterwaarts compatibel.
- Zet nooit de naam of andere gegevens van het kind in dit project: de site is openbaar.
- Online: https://guoshima.github.io/woordenvanger/ (GitHub Pages, branch main). Pushen naar main = publiceren.

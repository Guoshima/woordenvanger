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

## Modules en officiële doelen (Frans)
- `delen` in `data/fr.json`: 5de en 6de leerjaar (module 1-8) en 14 officiële doelen. Elke lijst heeft een `deel`. Ouders zetten delen of losse lijsten aan onder "Voor mama en papa"; `S.aan[taal][lijstId]` bewaart enkel wat ze zelf wijzigden. `"aan": true` = standaard aan.
- `bron`: `boek` (van foto's), `deels` (enkele woorden of thema's bevestigd), `gok` (vermoeden), `lijst` (officiële lijst). Komen er foto's van een module, vervang dan de voorlopige lijsten en zet `bron` op `boek`.
- Een kaart staat één keer volledig in het bestand. Een andere lijst verwijst ernaar met enkel de tekst: `"un chat"`. Haal je een kaart weg bij een module, kijk dan of een doel ernaar verwijst (controleer.mjs meldt het).
- `"soort": "regel"` voor kleine woorden (le, mon, du, ce, quel): `vervoeging`-rijen waarbij het eerste stuk het antwoord is. `"ding": true` bij een adjectief dat niet over mensen gaat. `deel: [...]` bij een spiekbriefregel = enkel tonen als dat deel aan staat.
- Kent hij `KLAAR` (85%) van wat aan staat, dan stelt de app het volgende deel voor.
- Noem de naam van de schoolmethode of uitgever niet in de app; voorbeeldzinnen bij voorlopige modules zijn zelf geschreven.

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

## Muzieknoten
- `noten.js`: sol- en fasleutel, `#noten` (overzicht) en `#notenspel`. Nieuwe noten per stap staan in `SLEUTEL[..].stappen`. Kleuren per noot zijn door de ouder gekozen (`KLEUR`).
- Niveau per noot 0-8 in `S.noten[sleutel].n`: onder 2 kleur op noot en knoppen, onder 4 enkel op de noot, daarna zwart. Alle open noten op 6 = volgende stap. Fout = 2 lager.
- Noten tellen mee voor punten en bonus, niet voor het taaloverzicht.
- Hij speelt piano. Klavier (`data-piano`, reageert op `pointerdown`) toont alle open noten, minstens één octaaf; puntje = centrale do. Zwarte toetsen klinken, maar worden nog niet gevraagd.
- Snelheidsronde `#notenrace`: instellingen in `RACE`, records in `S.noten.race["sol-piano"]`. Medaillepunten één keer per sleutel en speelwijze; verandert niets aan het niveau van de noten. Enkel tegen zijn eigen record.
- Ideeën: liedjes spelen (rechtenvrije kinderliedjes), nootduur, kruisen en mollen.

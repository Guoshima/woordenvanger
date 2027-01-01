# Woordenvanger

Oefen-app Frans en Engels (statische website, geen build) voor een kind dat net begint. Twee werelden: Pokémon en Minecraft. Gebruikers spreken Nederlands (Vlaanderen).

## Woordjes toevoegen (meestal vanaf een foto van het boekje)
1. Zet ze in `data/fr.json`, standaard als nieuwe lijst per bladzijde (`id` uniek, `naam` kort en herkenbaar).
2. Neem lidwoord, vertaling en voorbeeldzin over uit het boek en vertaal de zin in `zinNl`.
   - Zelfstandig naamwoord: `"g": "m"` of `"v"` (boek: blauw = mannelijk, groen = vrouwelijk).
   - Werkwoord (rood): `"soort": "werkwoord"` + `vervoeging` als `[["j'ai", "ik heb"], ...]`.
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
- Recepten of generaties: pas `tools/maak-beloningen.mjs` aan en draai het. Afbeeldingen worden van GitHub geladen (PokeAPI, InventivetalentDev), niet meegeleverd.
- Voortgang staat enkel in localStorage op de telefoon. Houd het formaat van `S` in `app.js` achterwaarts compatibel.
- Zet nooit de naam of andere gegevens van het kind in dit project: de site is openbaar.
- Online: https://guoshima.github.io/woordenvanger/ (GitHub Pages, branch main). Pushen naar main = publiceren.

// Maakt data/pokemon.json en data/minecraft.json uit openbare bronnen. Enkel nodig als je recepten/generaties wilt toevoegen.
import { writeFileSync } from 'node:fs';
const MC = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4';
const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv';
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };

const LANG = { 5: 'fr', 9: 'en', 6: 'de' }, poke = [];
for (const line of (await (await get(CSV)).text()).split('\n')) {
  const [id, l, name] = line.split(',');
  if (LANG[l] && id <= 1025) (poke[id - 1] ??= {})[LANG[l]] = name;
}
const GENS = [['Kanto', 1, 151], ['Johto', 152, 251], ['Hoenn', 252, 386], ['Sinnoh', 387, 493], ['Unova', 494, 649], ['Kalos', 650, 721], ['Alola', 722, 809], ['Galar', 810, 905], ['Paldea', 906, 1025]];
writeFileSync('data/pokemon.json', JSON.stringify({ groepen: GENS.map(([naam, van, tot], i) => ({ id: 'gen' + (i + 1), naam: `Generatie ${i + 1}`, sub: naam, van, tot })), namen: poke }));

const TIERS = [
  ['hout', 'Hout en start', 'Je eerste nacht', 'crafting_table stick torch chest ladder wooden_pickaxe wooden_sword wooden_axe wooden_shovel oak_door oak_fence oak_sign oak_boat bowl bookshelf campfire barrel oak_trapdoor'],
  ['ijzer', 'Steen en ijzer', 'Diep in de grot', 'furnace stone_pickaxe stone_sword iron_pickaxe iron_sword iron_axe iron_helmet iron_chestplate iron_leggings iron_boots bucket shears compass iron_door lantern rail minecart flint_and_steel smoker'],
  ['boerderij', 'Boerderij en jacht', 'Eten en avontuur', 'bread cookie cake pumpkin_pie golden_apple golden_carrot mushroom_stew beetroot_soup hay_block melon sugar_from_sugar_cane bow arrow fishing_rod lead painting item_frame paper book'],
  ['redstone', 'Diamant en redstone', 'Voor echte bouwers', 'diamond_pickaxe diamond_sword diamond_helmet diamond_chestplate clock redstone_torch repeater piston sticky_piston dispenser dropper hopper observer note_block jukebox tnt redstone_lamp powered_rail'],
  ['nether', 'Nether en End', 'Alleen voor helden', 'brewing_stand blaze_powder ender_eye enchanting_table beacon glowstone magma_cream fermented_spider_eye end_crystal respawn_anchor lodestone soul_torch soul_lantern spectral_arrow end_rod crossbow spyglass lightning_rod'],
];
const TAG = { wool: 'white_wool', planks: 'oak_planks', logs: 'oak_log', logs_that_burn: 'oak_log', coals: 'coal', wooden_slabs: 'oak_slab', stone_crafting_materials: 'cobblestone', stone_tool_materials: 'cobblestone', soul_fire_base_blocks: 'soul_sand' };
const TEX = { crafting_table: 'block/crafting_table_front', furnace: 'block/furnace_front', smoker: 'block/smoker_front', barrel: 'block/barrel_side', bookshelf: 'block/bookshelf', oak_fence: 'eigen/hek', hay_block: 'block/hay_block_side', melon: 'block/melon_side', piston: 'block/piston_side', sticky_piston: 'block/piston_top_sticky', dispenser: 'block/dispenser_front', dropper: 'block/dropper_front', observer: 'block/observer_front', jukebox: 'block/jukebox_side', tnt: 'block/tnt_side', enchanting_table: 'block/enchanting_table_side', respawn_anchor: 'block/respawn_anchor_side0', lodestone: 'block/lodestone_side', oak_slab: 'eigen/plaat', clock: 'item/clock_00', compass: 'item/compass_00', crossbow: 'item/crossbow_standby', pumpkin: 'block/pumpkin_side', quartz_block: 'block/quartz_block_side', chiseled_stone_bricks: 'block/chiseled_stone_bricks', chest: 'eigen/kist' , oak_log: 'block/oak_log'};
const lang = {}; for (const [k, f] of Object.entries({ fr: 'fr_fr', nl: 'nl_nl', en: 'en_us', de: 'de_de' })) lang[k] = await (await get(`${MC}/assets/minecraft/lang/${f}.json`)).json();
const lists = {}; for (const d of ['item', 'block']) lists[d] = new Set((await (await get(`${MC}/assets/minecraft/textures/${d}/_list.json`)).json()).files);
const items = {};
const add = (raw) => {
  const o = Array.isArray(raw) ? raw[0] : raw;
  const id = o.tag ? TAG[o.tag.replace('minecraft:', '')] : o.item.replace('minecraft:', '');
  if (!id) throw new Error('onbekende tag ' + o.tag);
  if (!items[id]) {
    const tex = TEX[id] ?? ['item', 'block'].filter((d) => lists[d].has(id + '.png')).map((d) => `${d}/${id}`)[0];
    if (!tex || (!tex.startsWith('eigen') && !lists[tex.split('/')[0]].has(tex.split('/')[1] + '.png'))) throw new Error('geen afbeelding voor ' + id);
    const n = (l) => lang[l][`item.minecraft.${id}`] ?? lang[l][`block.minecraft.${id}`];
    items[id] = { tex, fr: n('fr'), nl: n('nl'), en: n('en'), de: n('de') };
  }
  return id;
};
const groepen = [];
for (const [id, naam, sub, ids] of TIERS) {
  const recepten = [];
  for (const r of ids.split(' ')) {
    const j = await (await get(`${MC}/data/minecraft/recipes/${r}.json`)).json();
    const g = Array(9).fill(0);
    if (j.pattern) { const ox = j.pattern[0].length === 1 ? 1 : 0; j.pattern.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ' ') g[y * 3 + x + ox] = add(j.key[c]); })); }
    else j.ingredients.forEach((x, i) => { g[i] = add(x); });
    const uit = add({ item: j.result.item }); recepten.push({ id: uit, rooster: g, aantal: j.result.count ?? 1 });
  }
  groepen.push({ id, naam, sub, recepten });
}
writeFileSync('data/minecraft.json', JSON.stringify({ groepen, items }));
console.log(poke.length, 'pokémon;', groepen.map((g) => g.naam + ' ' + g.recepten.length).join(', '));

// Canonical data exporter: reads live JS source (src/weapons.js, src/clowns.js, src/arenas.js,
// src/progdata.js, src/cosmetics.js, src/billing/catalog.js, src/eggs.js, CONTRACT.md)
// and emits native/godot/data/game_data.json for PlayStation 5 / Xbox Series X|S / Switch builds.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { BADGES, CAMPAIGNS, TIERS } from '../src/progdata.js';
import { PACKS } from '../src/billing/catalog.js';
import { DEMO_ARENAS, DEMO_MODES, DEMO_EGGS, WEEKLY_SPOTLIGHT_POOL } from '../src/edition.js';

function parseGuns() {
  const src = readFileSync('src/weapons.js', 'utf8');
  const start = src.indexOf('export const GUNS = [');
  const end = src.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('Could not locate GUNS in src/weapons.js');
  const body = src.slice(start + 'export const GUNS = '.length, end + 2);
  // Safe isolated literal evaluation (weapons.js GUNS array uses only pure JS literals + .map)
  const guns = Function(`"use strict"; return (${body});`)();
  return guns.map((g) => ({
    id: g.id,
    name: g.name,
    sfx: g.sfx || 'pistol',
    dmg: g.dmg ?? 0,
    rate: g.rate ?? 1,
    mag: g.mag ?? 1,
    spread: g.spread ?? 0,
    reload: g.reload ?? 1,
    kick: g.kick ?? 0.02,
    auto: Boolean(g.auto),
    own: Boolean(g.own),
    court: Boolean(g.court),
    special: Boolean(g.special),
    pellets: g.pellets ?? 1,
    pierce: Boolean(g.pierce),
    proj: Boolean(g.proj),
    price: g.price ?? 0,
    color: g.color || '#ffd23f',
    hint: g.hint || '',
  }));
}

function parseClowns() {
  const src = readFileSync('src/clowns.js', 'utf8');
  const start = src.indexOf('export const TYPES = {');
  const end = src.indexOf('\n};', start);
  if (start < 0 || end < 0) throw new Error('Could not locate TYPES in src/clowns.js');
  const body = src.slice(start + 'export const TYPES = '.length, end + 2);
  const raw = Function(`"use strict"; return (${body});`)();
  return Object.entries(raw).map(([id, c]) => ({
    id,
    name: c.name,
    hp: c.hp,
    speed: c.speed,
    dmg: c.dmg,
    range: c.range,
    tok: c.tok,
    h: c.h,
    isBoss: id === 'boss',
  }));
}

function parseArenas() {
  const tourSrc = readFileSync('src/tour.js', 'utf8');
  const vStart = tourSrc.indexOf('export const venues = [');
  const vEnd = tourSrc.indexOf('\n];', vStart);
  if (vStart < 0 || vEnd < 0) throw new Error('Could not locate venues in src/tour.js');
  const venues = Function(`"use strict"; return (${tourSrc.slice(vStart + 'export const venues = '.length, vEnd + 2)});`)();

  const arSrc = readFileSync('src/arenas.js', 'utf8');
  const classics = [];
  for (const m of arSrc.matchAll(/\{\s*id:\s*'([a-z]+)',\s*name:\s*'([^']+)',\s*gravity:\s*([0-9.]+),\s*music:\s*'([^']+)',\s*blurb:\s*'([^']+)'/g)) {
    classics.push({ id: m[1], name: m[2], gravity: Number(m[3]), music: m[4], blurb: m[5], kind: 'classic' });
  }
  const mad = venues.map(([name, blurb, c1, c2], i) => ({
    id: `mad${i}`,
    name,
    gravity: i === 9 ? 0.48 : 1.0,
    music: ['moon', 'pier', 'bigtop', 'canyon', 'market'][i % 5],
    blurb,
    accent: c1,
    bg: c2,
    kind: 'tour',
  }));
  return [...classics, ...mad];
}

function parseCosmetics() {
  const src = readFileSync('src/cosmetics.js', 'utf8');
  const items = [];
  for (const re of src.matchAll(/add\('([a-z]+)',\s*\[([\s\S]*?)\]\)/g)) {
    const slot = re[1];
    const body = re[2];
    for (const m of body.matchAll(/\[\s*'([a-z0-9_]+)',\s*(?:'([^']+)'|"([^"]+)")\s*,\s*(null|\d+)/g)) {
      const key = m[1];
      const name = m[2] || m[3];
      const price = m[4] === 'null' ? null : Number(m[4]);
      items.push({ id: `${slot}_${key}`, slot, name, price });
    }
  }
  return items;
}

function parseEggs() {
  const src = readFileSync('src/eggs.js', 'utf8');
  const out = [];
  for (const m of src.matchAll(/id:\s*'([a-z]+)',\s*title:\s*'([^']+)',\s*threshold:\s*(\d+),\s*blurb:\s*'([^']+)',\s*duration:\s*([0-9.]+)/g)) {
    out.push({ id: m[1], title: m[2], threshold: Number(m[3]), blurb: m[4], duration: Number(m[5]) });
  }
  return out;
}

function mapTrophies() {
  // Base score by tier: Tin=10, Brass=15, Gold=20, Absurd=30. Then adjust to hit exactly 1000G.
  const psGrade = ['Bronze', 'Bronze', 'Silver', 'Gold'];
  const baseG = [10, 15, 20, 30];
  const trophies = BADGES.map((b) => ({
    id: b.id,
    name: b.name,
    tier: TIERS[b.tier]?.n || 'Tin',
    psGrade: b.tier === 1 && b.goal >= 150 ? 'Silver' : b.tier === 2 && b.goal >= 500 ? 'Gold' : psGrade[b.tier] || 'Bronze',
    xboxG: baseG[b.tier] || 10,
    stat: b.stat,
    goal: b.goal,
    note: b.note,
  }));
  // Normalize Xbox Gamerscore to exactly 1000G across all badges (add/subtract 5G increments on highest tiers).
  let total = trophies.reduce((sum, t) => sum + t.xboxG, 0);
  const sortedIdx = trophies
    .map((t, i) => ({ i, g: t.xboxG, goal: t.goal }))
    .sort((a, b) => b.g - a.g || b.goal - a.goal);
  let cursor = 0;
  while (total !== 1000 && cursor < 500) {
    const idx = sortedIdx[cursor % sortedIdx.length].i;
    if (total < 1000) {
      trophies[idx].xboxG += 5;
      total += 5;
    } else if (trophies[idx].xboxG > 5) {
      trophies[idx].xboxG -= 5;
      total -= 5;
    }
    cursor++;
  }
  return trophies;
}

const weapons = parseGuns();
const clowns = parseClowns();
const arenas = parseArenas();
const cosmetics = parseCosmetics();
const eggs = parseEggs();
const trophies = mapTrophies();
const xboxTotalG = trophies.reduce((s, t) => s + t.xboxG, 0);

const payload = {
  schemaVersion: 1,
  gameTitle: 'Full Court Carnage',
  studio: 'Whymania Productions',
  generatedAt: new Date().toISOString(),
  court: {
    width: 16,
    length: 30,
    walkableX: 11,
    walkableZ: 18,
    rimY: 3.05,
    rimRadius: 0.32,
    playerHoopZ: -13.2,
    clownHoopZ: 13.2,
    gravity: 9.81,
    quarterSeconds: 90,
    quarters: 4,
    headshotMultiplier: 2.1,
  },
  demoRules: {
    arenas: DEMO_ARENAS,
    modes: DEMO_MODES,
    eggs: DEMO_EGGS,
    maxPlayers: 4,
    weeklySpotlightPool: WEEKLY_SPOTLIGHT_POOL,
  },
  weapons,
  clowns,
  arenas,
  campaigns: CAMPAIGNS.map((c) => ({ id: c.id, name: c.name, steps: c.steps.length })),
  platinumTrophy: { id: 'platinum_legend', name: 'Full Court Legend', requirement: `Unlock all ${trophies.length} trophies.` },
  trophies,
  xboxTotalG,
  cosmetics,
  supporterPacks: PACKS,
  eggs,
};

mkdirSync(resolve('native/godot/data'), { recursive: true });
const outPath = resolve('native/godot/data/game_data.json');
writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n');
console.log(`export-native-data OK: ${weapons.length} weapons, ${clowns.length} clowns, ${arenas.length} arenas, ${trophies.length} trophies (${xboxTotalG}G), ${cosmetics.length} cosmetics, ${eggs.length} eggs -> ${outPath}`);

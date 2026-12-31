// Pure-Node validator for the Godot 4 native console vertical slice.
// Verifies project.godot, .tscn resource/node references, GDScript syntax hygiene, and game_data.json parity.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const GODOT_DIR = resolve('native/godot');
const errors = [];

const checkFile = (rel) => {
  const p = join(GODOT_DIR, rel);
  if (!existsSync(p)) {
    errors.push(`Missing required file: native/godot/${rel}`);
    return null;
  }
  return readFileSync(p, 'utf8');
};

// 1. project.godot checks
const proj = checkFile('project.godot');
if (proj) {
  for (const req of ['config_version=5', '[application]', '[autoload]', '[input]', 'GameData=', 'run/main_scene="res://scenes/Main.tscn"', 'move_forward=', 'fire=', 'jump=', 'dunk=', 'pause=']) {
    if (!proj.includes(req)) errors.push(`project.godot missing expected entry: ${req}`);
  }
}

// 2. .tscn scene integrity checks
for (const sceneRel of ['scenes/Main.tscn', 'scenes/BigTopArena.tscn']) {
  const text = checkFile(sceneRel);
  if (!text) continue;
  if (!text.startsWith('[gd_scene ')) errors.push(`${sceneRel}: missing [gd_scene header`);
  const extIds = new Set();
  for (const m of text.matchAll(/\[ext_resource\s+[^\]]*path="res:\/\/([^"]+)"[^\]]*id="([^"]+)"/g)) {
    extIds.add(m[2]);
    if (!existsSync(join(GODOT_DIR, m[1]))) {
      errors.push(`${sceneRel}: ext_resource points to missing file res://${m[1]}`);
    }
  }
  for (const m of text.matchAll(/ExtResource\("([^"]+)"\)/g)) {
    if (!extIds.has(m[1])) errors.push(`${sceneRel}: unresolved ExtResource("${m[1]}")`);
  }
  const subIds = new Set([...text.matchAll(/\[sub_resource\s+[^\]]*id="([^"]+)"/g)].map((m) => m[1]));
  for (const m of text.matchAll(/SubResource\("([^"]+)"\)/g)) {
    if (!subIds.has(m[1])) errors.push(`${sceneRel}: unresolved SubResource("${m[1]}")`);
  }
}

// 3. GDScript checks
const scriptsDir = join(GODOT_DIR, 'scripts');
const gdFiles = existsSync(scriptsDir) ? readdirSync(scriptsDir).filter((f) => f.endsWith('.gd')) : [];
if (gdFiles.length < 8) errors.push(`Expected >= 8 GDScript files, found ${gdFiles.length}`);
for (const file of gdFiles) {
  const src = readFileSync(join(scriptsDir, file), 'utf8');
  if (!/^extends\s+[A-Za-z0-9_]+/m.test(src)) {
    errors.push(`scripts/${file}: missing extends declaration`);
  }
  if (!src.includes('func ') && !src.includes('var ')) {
    errors.push(`scripts/${file}: file appears empty`);
  }
  // Verify balanced parentheses and braces
  let parens = 0;
  let braces = 0;
  for (const ch of src) {
    if (ch === '(') parens++;
    if (ch === ')') parens--;
    if (ch === '{') braces++;
    if (ch === '}') braces--;
    if (parens < 0 || braces < 0) {
      errors.push(`scripts/${file}: negative paren/brace nesting`);
      break;
    }
  }
  if (parens !== 0) errors.push(`scripts/${file}: unbalanced parentheses (${parens})`);
  if (braces !== 0) errors.push(`scripts/${file}: unbalanced braces (${braces})`);
}

// 4. game_data.json parity checks
const dataText = checkFile('data/game_data.json');
if (dataText) {
  let d;
  try {
    d = JSON.parse(dataText);
  } catch (e) {
    errors.push(`data/game_data.json invalid JSON: ${e.message}`);
  }
  if (d) {
    if (d.weapons?.length !== 15) errors.push(`Expected 15 weapons, got ${d.weapons?.length}`);
    if (d.clowns?.length !== 15) errors.push(`Expected 15 clowns, got ${d.clowns?.length}`);
    if (d.arenas?.length !== 17) errors.push(`Expected 17 arenas, got ${d.arenas?.length}`);
    if (d.trophies?.length !== 65) errors.push(`Expected 65 trophies, got ${d.trophies?.length}`);
    const gSum = (d.trophies || []).reduce((s, t) => s + Number(t.xboxG || 0), 0);
    if (gSum !== 1000) errors.push(`Expected Xbox Gamerscore total 1000G, got ${gSum}G`);
    if (d.eggs?.length !== 12) errors.push(`Expected 12 eggs, got ${d.eggs?.length}`);
    if (d.supporterPacks?.length !== 3) errors.push(`Expected 3 supporter packs, got ${d.supporterPacks?.length}`);
    if (d.court?.rimY !== 3.05 || d.court?.playerHoopZ !== -13.2) {
      errors.push('data/game_data.json court rim metrics do not match CONTRACT.md');
    }
  }
}

if (errors.length) {
  console.error('verify-godot FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log(`verify-godot PASSED: project.godot, 2 scenes, ${gdFiles.length} GDScripts, game_data.json (15 weapons, 15 clowns, 17 arenas, 65 trophies = 1000G).`);

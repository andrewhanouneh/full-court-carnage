// Pure-Node static validator for both Roblox Rojo projects (clown-hoops & big-top-repo).
// Verifies default.project.json paths, balanced Luau blocks, remote names, and zero banned gore terms.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve('roblox');
const PROJECTS = ['clown-hoops', 'big-top-repo'];
const BANNED = /\b(blood|gore|dismember|headless|stump|spurt|gib|gibs|decapitat\w*)\b/i;

const errors = [];
let fileCount = 0;

function walkLuau(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkLuau(p, out);
    else if (name.endsWith('.luau') || name.endsWith('.lua')) out.push(p);
  }
  return out;
}

function stripCommentsAndStrings(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src.slice(i, i + 4) === '--[[') {
      const end = src.indexOf(']]', i + 4);
      i = end < 0 ? src.length : end + 2;
      continue;
    }
    if (src.slice(i, i + 2) === '--') {
      const end = src.indexOf('\n', i + 2);
      out += '\n';
      i = end < 0 ? src.length : end + 1;
      continue;
    }
    if (src[i] === '"' || src[i] === "'") {
      const q = src[i++];
      out += ' "" ';
      while (i < src.length && src[i] !== q) {
        if (src[i] === '\\') i++;
        i++;
      }
      i++;
      continue;
    }
    out += src[i++];
  }
  return out;
}

function checkLuauBlocks(file, src) {
  const cleaned = stripCommentsAndStrings(src);
  const tokens = cleaned.match(/\b(function|if|then|elseif|else|for|while|repeat|until|do|end)\b/g) || [];
  let depth = 0;
  let pendingIfThen = false;
  let pendingLoopDo = false;
  const stack = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'function') {
      stack.push('function');
      depth++;
    } else if (t === 'if') {
      // Distinguish statement `if ... then` from Luau inline expression `if cond then a else b`
      const prev = tokens[i - 1];
      if (prev === 'end' || prev === 'then' || prev === 'do' || prev === 'else' || prev === 'elseif' || i === 0) {
        pendingIfThen = true;
      } else {
        // Could still be a statement right after an identifier; check line start directly
        pendingIfThen = true;
      }
    }
  }
  // More accurate line-oriented block checker supporting Luau if-expressions
  let opens = 0;
  let ends = 0;
  let repeats = 0;
  let untils = 0;
  for (const rawLine of cleaned.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    // Count function declarations/expressions (not inside string literals)
    const fnMatches = line.match(/\bfunction\b/g);
    if (fnMatches) opens += fnMatches.length;
    // Count statement `if ... then` only when line starts with `if ` (inline Luau `x = if c then a else b` has no `end`)
    if (/^if\b/.test(line) && /\bthen\b/.test(line)) opens++;
    // Count `for ... do` and `while ... do`
    if (/^(for|while)\b/.test(line) && /\bdo\b/.test(line)) opens++;
    if (/\brepeat\b/.test(line)) repeats++;
    if (/\buntil\b/.test(line)) untils++;
    const endMatches = line.match(/\bend\b/g);
    if (endMatches) ends += endMatches.length;
  }
  if (opens !== ends) {
    errors.push(`${file}: unbalanced Luau blocks (opens=${opens}, ends=${ends})`);
  }
  if (repeats !== untils) {
    errors.push(`${file}: unbalanced repeat/until (repeats=${repeats}, untils=${untils})`);
  }
}

for (const proj of PROJECTS) {
  const dir = join(ROOT, proj);
  const projJsonPath = join(dir, 'default.project.json');
  if (!existsSync(projJsonPath)) {
    errors.push(`${proj}: missing default.project.json`);
    continue;
  }
  let config;
  try {
    config = JSON.parse(readFileSync(projJsonPath, 'utf8'));
  } catch (e) {
    errors.push(`${proj}: invalid JSON in default.project.json (${e.message})`);
    continue;
  }
  const paths = [];
  const collectPaths = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.$path === 'string') paths.push(node.$path);
    for (const v of Object.values(node)) collectPaths(v);
  };
  collectPaths(config.tree);
  for (const rel of paths) {
    if (!existsSync(join(dir, rel))) {
      errors.push(`${proj}: missing mapped $path "${rel}"`);
    }
  }

  const files = walkLuau(join(dir, 'src'));
  if (!files.length) errors.push(`${proj}: no .luau files found`);

  const remotesFile = files.find((f) => f.endsWith('Remotes.luau'));
  const declaredRemotes = new Set();
  if (remotesFile) {
    const rSrc = readFileSync(remotesFile, 'utf8');
    for (const m of rSrc.matchAll(/"([A-Z][A-Za-z0-9]+)"/g)) {
      if (m[1] !== 'Folder' && m[1] !== 'RemoteEvent' && m[1] !== 'ReplicatedStorage' && m[1] !== 'WhymaniaRemotes' && m[1] !== 'BigTopRepoRemotes') {
        declaredRemotes.add(m[1]);
      }
    }
  }

  for (const f of files) {
    fileCount++;
    const src = readFileSync(f, 'utf8');
    if (BANNED.test(src)) {
      const m = src.match(BANNED);
      errors.push(`${f}: banned gore term "${m[0]}" found (Roblox builds must be All-Ages confetti-only)`);
    }
    checkLuauBlocks(f, src);
    for (const m of src.matchAll(/Remotes\.Get\("([A-Za-z0-9_]+)"\)/g)) {
      if (declaredRemotes.size && !declaredRemotes.has(m[1])) {
        errors.push(`${f}: Remotes.Get("${m[1]}") not declared in Remotes.luau`);
      }
    }
  }
}

if (errors.length) {
  console.error('verify-roblox FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log(`verify-roblox PASSED: ${PROJECTS.length} Rojo projects, ${fileCount} Luau files, 0 gore terms, all remotes & blocks valid.`);

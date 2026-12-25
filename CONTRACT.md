# FULL COURT CARNAGE: module contracts
Original first-person shooter + basketball hybrid. You vs. killer clowns. Vanilla ES modules, three.js r188
(`import * as THREE from 'three'`), bundled by esbuild into ONE html file. No network assets: every texture (canvas),
model (primitives/merged geometry) and sound (WebAudio) is procedural. Tone: absurd, Saturday-night cartoon mayhem,
PG-13, confetti instead of gore. Everything original: no existing game/film/sports names, characters, logos, songs
(traditional/public-domain melodies are fine, no modern lyrics).
Look: rich, stylised, high-contrast night-carnival; bloom is on (emissive colours > 1 glow). ACES tone mapping, sRGB output.
Units metres, Y up. No em dashes in any player-facing text. Must hold 60fps on a laptop: merge/instance repeated things,
few real lights (prefer emissive + baked-looking materials), <= 1 shadow-casting light per scene.

Court (all arenas): floor y=0, x in [-8,8], z in [-15,15]. Player spawns z=+6 looking to -z.
Rims: centre (0, 3.05, -13.2) = the hoop the PLAYER scores on; (0, 3.05, +13.2) = hoop CLOWNS score on. Rim radius 0.32.
CORE draws hoops, backboards, balls, clowns, guns, HUD. Playable/walkable area is |x|<11, |z|<18; nothing tall may be inside it.

## src/audio.js
export class GameAudio {
  constructor(); init() // call from user gesture, idempotent, creates AudioContext; all methods are no-ops before init
  setVolumes({master,music,sfx}) // 0..1
  sfx(name, {gain=1,pan=0,rate=1}={})
  playMusic(track) // 'menu'|'bigtop'|'canyon'|'pier'|'moon'|'boss'|'shop'|null; crossfades; loops; generative, high energy
  setIntensity(x)  // 0..1 adds layers
  duck(on)
  say(text, {who='announcer'}={}) // speechSynthesis if available, wrapped in try/catch; silent otherwise
  playTune(id) // returns {stop(), duration, beat(t)->phase 0..1, syllables:[{t,dur,text}]}
  // tunes: 'hava' (Hava Nagila traditional melody SUNG by a synthesized formant baritone old-man voice with vibrato + clarinet,
  // accordion oom-pah, claps, speeding up, about 38s), 'hula' (ukulele + slide island groove with sleigh bells, 24s),
  // 'mariachi','opera','polka','elevator','spooky','spacewaltz' (original tunes, 16 to 24s each)
}
sfx names: pistol, smg, shotgun, rail, launcher, explosion, reload, empty, swap, hit, headshot, kill, honk, squeak, laugh,
bounce, rim, swish, dunk, buzzer, whistle, pickup, token, buy, denied, streak, hurt, death, step, jump, land, pie, charge, perfect,
crowd, boo, horn, slowmo_in, slowmo_out, duck, moo, goose, unlock, click, glass, boing, zamboni, thunder

## src/arenas.js
export const ARENAS = [{id:'bigtop',name},{id:'canyon',name},{id:'pier',name},{id:'moon',name}] (add gravity, music, blurb)
export function buildArena(id, {quality}) -> {group, background(THREE.Color|Texture), fog, env?:null, update(t,dt,{intensity}),
  spawns:[THREE.Vector3 x>=8 around the edge where clowns enter], sun:DirectionalLight (shadow caster, shadow camera covers the court),
  shootables:[{mesh, id, onHit(ctx)}] // e.g. scoreboard, moon, hot-dog vendor; ctx={audio,toast(msg),tokens(n),confetti(pos),rain(kind)}
  setScore(home,away,clock,quarter) // paints the in-world jumbotron
  setJumbotronText(str), dispose()}
bigtop = giant circus tent w/ packed instanced clown-crowd stands, trapeze, string lights, hanging jumbotron, hot-dog vendor.
canyon = court on a mesa on the rim of the Grand Canyon at sunset, layered strata, river below, condors, saguaro-like cacti.
pier = neon carnival pier at night over reflective ocean, turning ferris wheel, roller coaster with moving train, fireworks.
moon = lunar crater, big Earth, abandoned lawnmower, flag with a clown nose, astronauts in lawn chairs watching.

## src/eggs.js
export const EGGS = [{id,title,threshold,blurb,duration, build(ctx) -> {scene, camera, update(t,dt), captions:[{t,dur,text}], dispose()}}]
ctx = {THREE, audio, aspect, quality}. t seconds from start. build() may start its tune via audio.playTune and must stop it in dispose().
These are fully-directed 3D cutscenes (18 to 40s, several camera cuts/moves), unlocked at lifetime token thresholds. They are THE joke payoff.

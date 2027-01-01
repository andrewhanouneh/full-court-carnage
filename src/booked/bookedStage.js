import { studio } from './bookedStudio.js';
import { palette, court } from './bookedPaint.js';
import { gym, lower, hand, light, buzzer } from './bookedHalls.js';
import { cloth, lens, crowd, van } from './bookedCarnival.js';
import { wax, stilt, fan, heart } from './bookedTheatre.js';
import { chalk, ref, foul, ear } from './bookedSideshows.js';

const stages = { gym, hand, light, buzzer, cloth, lens, crowd, van, wax, stilt, fan, heart, chalk, ref, foul, ear };
function venue(kind, down) {
  if (kind === 'gym' && down) return 'lower';
  return Object.hasOwn(stages, kind) ? kind : 'gym';
}

export function sky(kind, down = false) {
  return palette(venue(kind, down))[0];
}

// One instanced set per loaded court. Gameplay actors live in a sibling layer.
// The host snapshot moves the paint even if the decorative clock is frozen.
export function scenery(k, parent, kind, down = false, es = false) {
  const theme = venue(kind, down);
  const scene = studio(k, parent, es);
  const { root, cue } = scene;
  const w = theme === 'cloth' ? 10 : 9;
  const l = theme === 'cloth' ? 13 : theme === 'lens' ? 7.5 : 14;
  court(scene, theme, w, l);
  const dress = theme === 'lower' ? lower : stages[theme];
  dress(scene, w, l);

  const initial = { w, l };
  function pose(t, q = initial) {
    const state = Number.isFinite(q?.l) ? q : initial;
    for (let i = 0; i < cue.length; i++) cue[i](t, state);
  }
  pose(0);
  return { root, pose };
}

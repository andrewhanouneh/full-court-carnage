import { Vector3 } from 'three';
import { isBot, shortName } from './botKit.js';
import { floor } from './infinityData.js';

// Keep the local player readable even when a giant blocks the camera.
// Opponents in Hide and Seek keep their disguise.
export function arenaNames(hud, es) {
  const layer = document.createElement('div');
  layer.id = 'whyNames';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:4;contain:strict';
  const style = document.createElement('style');
  style.textContent = `
 #whyNames span{position:absolute;left:0;top:0;display:block;width:max-content;max-width:112px;color:#fff;background:#161027e8;
 font:800 11px/16px system-ui,sans-serif;white-space:nowrap;padding:0 6px;border-radius:4px;border-bottom:2px solid var(--seat)}
 #whyNames span[hidden]{display:none}
 #whyNames span.mine{z-index:1;background:#fff3a1;color:#180f2c;border-color:#ffb526}
 #whyNames .mine:after{content:"";position:absolute;top:100%;left:50%;transform:translateX(-50%);border:5px solid transparent;border-top-color:#ffb526}
 @media(max-width:680px){#whyNames span{font-size:10px;line-height:14px;padding:0 4px}}
 `;
  layer.append(style);
  hud.lastChild.before(layer);
  const names = Array.from({ length: 8 }, () => layer.appendChild(document.createElement('span')));
  const point = new Vector3();
  return (q, me, t, cam, paint) => {
    const w = innerWidth,
      h = innerHeight;
    const occupied = [];
    const roster = Object.values(q.crew).sort(
      (p, s) => Number(s === me) - Number(p === me) || Number(isBot(p)) - Number(isBot(s)),
    );
    let visible = 0;
    for (const u of roster) {
      const own = u === me;
      if (!own && u.hide > t) continue;
      const height = u.ghost ? 3.2 : q.j === 5 ? 4.35 : u.rig ? 3.5 : 2.8;
      point.set(u.x, floor(q.map, u.x, u.z, t) + u.h + height, u.z).project(cam);
      if (point.z > 1 || point.z < -1) continue;
      const text = own ? (es ? 'TÚ' : 'YOU') : w <= 680 && isBot(u) ? 'BOT' : shortName(u);
      const half = 6 + text.length * (w <= 680 ? 3.8 : 4.2);
      const x = Math.round((1 + point.x) * w * 0.5);
      let y = Math.round((1 - point.y) * h * 0.5) - 20;
      if (own) y = Math.max(Math.min(110, h * 0.24), y);
      if (
        !own &&
        (x < half ||
          x > w - half ||
          y < Math.min(109, h * 0.23) ||
          y > h - 50 ||
          occupied.some((a) => Math.abs(a.x - x) < a.half + half + 3 && Math.abs(a.y - y) < 21))
      )
        continue;
      const label = names[u.id];
      if (!label) continue;
      occupied.push({ x, y, half });
      visible |= 1 << u.id;
      if (label.textContent !== text) label.textContent = text;
      label.classList.toggle('mine', own);
      label.style.setProperty('--seat', paint[u.id % 8]);
      label.style.transform = 'translate(' + x + 'px,' + y + 'px) translateX(-50%)';
    }
    names.forEach((el, i) => {
      const hide = !(visible & (1 << i));
      if (el.hidden !== hide) el.hidden = hide;
    });
  };
}

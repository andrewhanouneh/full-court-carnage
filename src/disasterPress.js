import { dareText } from './sideShow.js'
import { shortName, playerLabel } from './botKit.js'
import { drawSeal } from './disasterSeal.js';
import { arenas, disasterFor, haunting, instruments, titans } from './disasterData.js';
import { prizes } from './disasterPrizes.js';

const ink = '#121f37',
  paper = '#fff3d7',
  cherry = '#b51f38';
const serif = 'Georgia, "Times New Roman", serif';
const sans = 'system-ui, sans-serif';
function split(ctx, s, w) {
  const rows = [];
  for (const word of s.split(/\s+/)) {
    const i = rows.length - 1,
      txt = rows[i] + ' ' + word;
    if (!rows.length || ctx.measureText(txt).width > w) rows.push(word);
    else rows[i] = txt;
  }
  return rows;
}
// Draw only the game's own WebGL frame. No hostnames, room codes, player names or browser content.
export function frontPage(canvas, scene, frame, b, cover, q, headline) {
  const shot = frame.q;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return false;
  const fill = (x, y, w, h, c = ink) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const type = (s, x, y, size, w = 974, color = ink, font = sans, weight = 800) => {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.fillText(s, x, y, w);
  };
  const width = 1080;
  canvas.width = width;
  canvas.height = 1350;
  fill(0, 0, width, 1350, paper);
  fill(0, 0, width, 16);
  const padding = 52;
  const section = (shot.undead ? 'ZOMBIES' : 'SPORTS') + '   /   ' + arenas[shot.map][0].toUpperCase();
  type(section, padding, 59, 23, 735);
  type('ONE GOOSE PER COPY', 773, 59, 21, 255, cherry);
  fill(padding, 76, 976, 4);
  drawSeal(ctx, padding - 8, 85, 126);
  type('The Whyopolis Times', 182, 177, 89, 847, ink, serif, 900);
  fill(padding, 218, 976, 7);
  fill(padding, 231, 976, 2);
  const story = cover || headline;
  let size = 72,
    rows;
  do {
    ctx.font = '900 ' + size + 'px ' + serif;
    rows = split(ctx, story, 972);
    if (rows.length <= 2) break;
    size -= 2;
  } while (size >= 44);
  const rowHeight = Math.min(size + 1, Math.floor(139 / rows.length));
  rows.forEach((s, i) =>
    type(
      s,
      padding,
      340 + (i - (rows.length - 1) * 0.5) * rowHeight,
      Math.min(size, rowHeight + 4),
      974,
      ink,
      serif,
      900,
    ),
  );
  const credit =
    shortName(b) +
    '  /  ' +
    (b.ghost ? haunting[b.role] : b.hero ? titans[b.hero - 1] : instruments[b.tool]);
  fill(52, 412, 976, 551);
  ctx.drawImage(scene, 56, 416, 968, 543);
  type(credit, padding, 1000, 22, 523);
  ctx.textAlign = 'right';
  type(
    shot.total > 1
      ? (shot.total === 100 ? 'DAY ' : 'CHAPTER ') + (shot.chapter + 1) + ' OF ' + shot.total
      : 'COURTSIDE EDITION',
    1028,
    1000,
    21,
    417,
    cherry,
  );
  ctx.textAlign = 'left';
  fill(52, 1022, 976, 3);
  fill(613, 1045, 2, 202);
  type('THE OFFICIAL ACCOUNT', 52, 1065, 22, 535, cherry);
  const records = prizes(q),
    leaders = (q.winners || []).map((id) => playerLabel(q, id)).join(', ');
  const stats = leaders ? 'Winners  /  ' + leaders : 'No trophies survived the incident.';
  type(stats, 52, 1113, 30, 533, ink, serif);
  const item = q.crew[b.id] || b;
  type(
    shortName(b) +
      '    /    ' +
      item.points +
      ' PTS    /    ' +
      item.ko +
      (item.ko === 1 ? ' KO' : ' KOs'),
    52,
    1154,
    25,
    535,
  );
  const c = q.city;
  type(
    c.citizens +
      (c.citizens === 1 ? ' resident. ' : ' residents. ') +
      c.sites.length +
      (c.sites.length === 1 ? ' building.' : ' buildings.'),
    52,
    1195,
    26,
    526,
    ink,
    serif,
    600,
  );
  type('Zoning appeals are open until yesterday.', 52, 1232, 24, 528, ink, serif, 500);
  type('AWARDS DESK', 645, 1065, 22, 359, cherry);
  const winner = records.find((a) => a[1] === b.id) ||
    records[0] || ['Certificate of attendance', b.id, 'Present'];
  ctx.font = '900 30px ' + serif;
  const badge = split(ctx, winner[0], 375);
  badge.forEach((s, i) => type(s, 645, 1110 + 33 * i, 30, 381, ink, serif, 900));
  type(playerLabel(q, winner[1]) + '   /   ' + winner[2], 645, 1230, 23, 378);
  fill(52, 1261, 976, 4);
  type('WHYMANIA', 52, 1306, 28, 196);
  type(disasterFor(q.mode).title, 265, 1306, 25, 760, cherry);
  return true;
}

// The snapshot cut is chosen on the coalesced host simulation, so a 10 Hz
// spectator and a 60 Hz host can both catch the moment after an impact.
export function signalFor(q, prev, focus) {
  if (!prev || prev.round !== q.round || prev.finished || prev.intermission) return null;
  const name = q.boss.finale === 'moon' ? 'Undead moon' : q.title;
  const top = q.crew[q.top] || q.crew[focus] || Object.values(q.crew)[0];
  const tag = (kind, title, rank, id = top.id) => ({ kind, title, rank, id, round: q.round });
  if (prev.boss.hp > 0 && !q.boss.hp)
    return tag('victory', name + ' files for early retirement', 10, q.boss.lastHit ?? top.id);
  if (q.boss.hp && q.boss.phase > prev.boss.phase)
    return tag('boss', name + ' changes tactics, city changes pants', 7, q.boss.lastHit ?? top.id);
  for (const u of Object.values(q.crew)) {
    const a = prev.crew[u.id];
    if (!a || u.left) continue;
    const p = shortName(u);
    if((u.posted||0)>(a.posted||0))return tag('mail',p+' mails a boxing glove first class',10,u.id)
    if(q.dare?.won && q.dare.leader===u.id && (!prev.dare?.won||prev.dare.serial!==q.dare.serial))
      return tag('dare',p+' wins '+dareText(q.dare)[0]+', retires from normal sports',9,u.id)
    if((u.chain||0)>=(a.chain||0)+1&&u.chain>=2)
      return tag('chain',p+' knocks down a neighborhood, wins zoning appeal',8,u.id)
    if (u.revives > a.revives)
      return tag('revive', p + ' comes back to life, misses deadline anyway', 9, u.id);
    if (u.ghost && !a.ghost) return tag('haunt', p + ' takes a job in the afterlife', 7, u.id);
    if (u.deck && !a.deck) return tag('deck', p + ' finds standing room on a moving vehicle', 7, u.id);
    if (u.captured && !a.captured)
      return tag('cart', p + ' accidentally checks out the entire vehicle', 8, u.id);
    if (u.h >= 10 && a.h < 10) return tag('flight', p + ' leaves town without using the exit', 6, u.id);
    if (u.breaks - a.breaks > 1) return tag('demolition', p + ' simplifies the skyline', 7, u.id);
  }
  if (q.events > prev.events) return tag('storm', 'Officials insist this was in the forecast', 5, focus);
  if (q.intermission || (q.finished && q.success))
    return tag(
      'checkpoint',
      'Local team clears ' +
        (q.total > 1 ? (q.total === 100 ? 'day ' : 'chapter ') + (q.chapter + 1) : 'an inspection'),
      4,
    );
  if (q.progress > prev.progress) return tag('goal', 'Witnesses report actual progress', 3);
  return null;
}

/** "The Daily Honk" post-match tabloid front page and offline 1200x675 share card PNG generator. */
import { HOUSE_RULES } from './story.js';

export function computeGrade(win, score = [0, 0], stats = {}, peakTier = 0) {
  const [you = 0, clowns = 0] = score;
  const pts =
    (win ? 48 : 12) +
    Math.max(-10, Math.min(25, (you - clowns) * 1.5)) +
    Math.min(18, (peakTier || 0) * 3.2) +
    Math.min(10, (stats.dunks || 0) * 3) +
    Math.min(8, (stats.threes || 0) * 2) +
    Math.min(8, (stats.heads || 0) * 0.7);
  if (pts >= 92 && win) return { letter: 'S+', color: '#fff2a6', bg: '#b3123f', verdict: 'FRONT-PAGE LEGEND' };
  if (pts >= 78) return { letter: 'S', color: '#ffd23f', bg: '#8d0d35', verdict: 'PURE BOX OFFICE' };
  if (pts >= 64) return { letter: 'A', color: '#2ee6d6', bg: '#0b5a63', verdict: 'CITY HERO' };
  if (pts >= 48) return { letter: 'B', color: '#6dff5c', bg: '#215416', verdict: 'SOLID SHIFT' };
  if (pts >= 32) return { letter: 'C', color: '#e5d6ff', bg: '#45207e', verdict: 'WORK IN PROGRESS' };
  return { letter: 'D', color: '#ff8fa8', bg: '#4d0b22', verdict: 'BLAME THE SHOES' };
}

export function makeHeadline({ win = false, mode = 'match', score = [0, 0], stats = {}, peakRank = 'D', peakName = 'BENCHWARMER', round = 0 } = {}) {
  const [you = 0, clowns = 0] = score;
  if (mode === 'zombies') {
    return win
      ? { head: `SURVIVED ROUND ${round} OF THE UNDEAD CIRCUS`, sub: `${stats.kills || 0} shamblers retired. City concessions remain open.` }
      : { head: `UNDEAD CLOWNS CLAIM ROUND ${round} BUFFET`, sub: `Hero took ${stats.kills || 0} with them before dropping.` };
  }
  if (mode === 'school') {
    return { head: 'LOCAL WALK-ON EARNS CLOWN SCHOOL DIPLOMA', sub: 'City hands over one balloon animal and full starting rights.' };
  }
  if (peakRank === 'SSS' && win) {
    return { head: 'WHYMANIA! DEED SAVED IN UNHINGED SPECTACLE', sub: `Peak style: ${peakName}. Giggles spotted fleeing in a sedan.` };
  }
  if ((stats.dunks || 0) >= 3 && win) {
    return { head: 'RIM DESTROYED, CLOWNS FILE COMPLAINT', sub: `${stats.dunks} slams delivered as the court deed stays home.` };
  }
  if ((stats.threes || 0) >= 3 && win) {
    return { head: 'RAINING THREES OVER THE BIG TOP', sub: `${stats.threes} triples buried Giggles' 19 forged permits.` };
  }
  if ((stats.heads || 0) >= 8 && win) {
    return { head: 'RECORD HONKER ACCURACY STUNS LEAGUE', sub: `${stats.heads} headshots recorded before midnight tip.` };
  }
  if (win) {
    return { head: `CITY WINS ${you} TO ${clowns}, GIGGLES EVICTED`, sub: `Peak style: ${peakRank} (${peakName}). Morty sang two encores.` };
  }
  return { head: `CIRCUS STEALS ${clowns} TO ${you} HEARTBREAKER`, sub: 'Coach Bubbe demands extra laps and fewer pie splats tomorrow.' };
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function renderTabloidHtml(data) {
  if (!data) return '';
  const { grade, headline, peakRank, peakName, perks = [] } = data;
  const perkNames = perks.map((id) => HOUSE_RULES.find((r) => r.id === id)?.name || id);
  const pills = perkNames.length
    ? `<div class="tpPerks">${perkNames.map((n) => `<i>${esc(n)}</i>`).join('')}</div>`
    : '';
  return `<div class="tpMast"><span>THE DAILY HONK</span><small>SPECIAL EDITION • WHYMANIA.COM</small></div>
    <div class="tpBody">
      <div class="tpCopy">
        <h3>${esc(headline.head)}</h3>
        <p>${esc(headline.sub)}</p>
        <div class="tpMeta"><b>STYLE: ${esc(peakRank)}</b><span>${esc(peakName)}</span></div>
        ${pills}
      </div>
      <div class="tpStamp" style="--sc:${grade.color};--sb:${grade.bg}"><strong>${esc(grade.letter)}</strong><small>${esc(grade.verdict)}</small></div>
    </div>`;
}

export function downloadTabloidCard(data) {
  if (!data || typeof document === 'undefined') return false;
  const { grade, headline, score = [0, 0], stats = {}, peakRank = 'D', peakName = 'BENCHWARMER', perks = [] } = data;
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 675;
  const g = c.getContext('2d');
  if (!g) return false;

  // Background gradient (dark plum to deep circus wine)
  const bg = g.createLinearGradient(0, 0, 1200, 675);
  bg.addColorStop(0, '#19082d');
  bg.addColorStop(1, '#3a0d26');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1200, 675);

  // Outer circus gold border
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 10;
  g.strokeRect(24, 24, 1152, 627);

  // Masthead banner
  g.fillStyle = '#ffd23f';
  g.fillRect(42, 42, 1116, 78);
  g.fillStyle = '#19082d';
  g.font = '900 46px Impact, "Arial Black", sans-serif';
  g.textBaseline = 'middle';
  g.fillText('THE DAILY HONK', 68, 82);
  g.font = '700 22px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText('FULL COURT CARNAGE • SPECIAL EDITION', 1134, 82);
  g.textAlign = 'left';

  // Headline (wrap cleanly across up to 2 lines)
  g.fillStyle = '#fff6e6';
  g.font = '900 50px Impact, "Arial Black", sans-serif';
  const words = String(headline.head || '').split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + w).trim().length > 28 && lines.length < 2) lines.push(w);
    else lines[lines.length - 1] = (cur + ' ' + w).trim();
  }
  lines.forEach((ln, i) => g.fillText(ln, 64, 186 + i * 58));

  // Subhead
  g.fillStyle = '#2ee6d6';
  g.font = '700 26px system-ui, sans-serif';
  g.fillText(String(headline.sub || '').slice(0, 66), 64, 186 + lines.length * 58 + 14);

  // Grade stamp badge on right
  g.save();
  g.translate(1000, 315);
  g.rotate(-0.14);
  g.fillStyle = grade.bg;
  g.strokeStyle = grade.color;
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(-120, -108, 240, 216, 22);
  g.fill();
  g.stroke();
  g.fillStyle = grade.color;
  g.font = '900 108px Impact, "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.fillText(grade.letter, 0, -12);
  g.font = '800 18px system-ui, sans-serif';
  g.fillText(grade.verdict, 0, 74);
  g.restore();

  // Stat tiles row
  const tiles = [
    ['FINAL', `${score[0] ?? 0} : ${score[1] ?? 0}`, '#2ee6d6'],
    ['STYLE', `${peakRank}`, '#ffd23f'],
    ['CLOWNS', `${stats.kills ?? 0}`, '#ff5c84'],
    ['DUNKS', `${stats.dunks ?? 0}`, '#ff9d2e'],
  ];
  tiles.forEach(([lbl, val, col], i) => {
    const x = 64 + i * 268;
    const y = 446;
    g.fillStyle = '#120620';
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(x, y, 244, 120, 14);
    g.fill();
    g.stroke();
    g.fillStyle = col;
    g.font = '800 20px system-ui, sans-serif';
    g.fillText(lbl, x + 20, y + 32);
    g.fillStyle = '#fff6e6';
    g.font = '900 48px Impact, "Arial Black", sans-serif';
    g.fillText(val, x + 20, y + 86);
  });

  // Footer ribbon
  const perkList = perks.map((id) => HOUSE_RULES.find((r) => r.id === id)?.name || id).slice(0, 3);
  g.fillStyle = '#ffd23f';
  g.font = '700 21px system-ui, sans-serif';
  g.fillText(perkList.length ? `HOUSE RULES: ${perkList.join('  •  ')}` : `PEAK STYLE: ${peakName}`, 64, 614);
  g.fillStyle = '#fff6e6';
  g.textAlign = 'right';
  g.fillText('PLAY FREE AT WHYMANIA.COM', 1134, 614);

  const link = document.createElement('a');
  link.download = 'full-court-carnage-front-page.png';
  link.href = c.toDataURL('image/png');
  link.click();
  return true;
}

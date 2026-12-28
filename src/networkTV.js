import { events, worlds, chain, bosses, rides, combos } from './complaintData.js';
// Export a self-contained silent tactical replay. Data is limited to numeric positions.
function show(canvas, frames) {
  const pen = canvas.getContext('2d');
  let i = 0;
  const draw = () => {
    if (!canvas.isConnected) return;
    const a = frames[i % frames.length],
      phase = Math.floor(i / frames.length) % 3;
    pen.fillStyle = '#171024';
    pen.fillRect(0, 0, 600, 330);
    pen.save();
    pen.translate(300, 166);
    pen.rotate([-0.12, 1.57, 0.65][phase]);
    const scale = [8, 6, 10][phase];
    pen.scale(scale, scale);
    if (phase === 2) pen.translate(-a[0][0], -a[0][1]);
    pen.strokeStyle = '#e3bc90';
    pen.lineWidth = 0.23;
    pen.strokeRect(-10, -15, 20, 30);
    pen.beginPath();
    pen.arc(0, 0, 4, 0, 7);
    pen.stroke();
    for (const [x, z, k] of a) {
      pen.fillStyle = ['#ffda53', '#f35069', '#71ffb7', '#47aafa', '#ca73ff'][k];
      pen.beginPath();
      pen.arc(x, z, [0.77, 0.51, 1, 1, 1.45][k], 0, 7);
      pen.fill();
    }
    pen.restore();
    pen.fillStyle = '#fff4ca';
    pen.font = 'bold 17px system-ui';
    pen.fillText(
      'WHY SPORTS    /    ' + ['BLIMP', 'SIDELINE', 'PLAYER CAM'][phase] + '    •    HALF SPEED',
      16,
      28,
    );
    pen.font = '14px system-ui';
    pen.fillText('Gold players     Red enemies     Green target     Blue cars     Violet boss', 16, 315);
    i++;
    setTimeout(draw, 200);
  };
  draw();
}
export const NetworkTV = {
  newsTick() {
    const { g, t, s, m } = this,
      q = s.why;
    if (!this.stationBanner) {
      const el = (this.stationBanner = document.createElement('div'));
      el.style.cssText =
        'position:fixed;left:50%;transform:translateX(-50%);top:18%;max-width:88vw;text-align:center;background:#230e21eb;color:#fff1b7;padding:5px 12px;border-left:5px solid #ff3159;z-index:10;pointer-events:none;font:800 clamp(11px,1.4vw,17px) system-ui';
      document.body.append(el);
    }
    const el = this.stationBanner;
    el.hidden = q.ticker < t || g.state !== 'play';
    if (!g.save.calm)
      el.style.transform =
        q.glitch > t ? 'translateX(' + (-50 + Math.sin(t * 4) * 22) + '%) rotate(-5deg)' : 'translateX(-50%)';
    el.textContent = q.bulletin;
    if (t < (this.sample || 0)) return;
    this.sample = t + 0.1;
    const frames = (this.samples ??= []);
    const point = (p, k) => [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, k];
    frames.push([
      ...m.list.map(([, a]) => point(a.pos, 0)),
      ...g.clowns.slice(0, 30).map((c) => point(c.pos, c.type === 'boss' ? 4 : 1)),
      point(q, 2),
      ...q.fleet.map((c) => point(c, 3)),
    ]);
    if (frames.length > 100) frames.shift();
  },
  frontPage(win) {
    const { s, stats: a, m } = this,
      q = s.why,
      u = this.me;
    if (!q) return;
    const name = worlds[q.theme],
      day = Math.floor(Date.now() / 86400000);
    const goals = (a.records ??= {});
    const awards = [];
    for (const [label, score] of [
      [name + ' • KOs', u.kos],
      [name + ' • deliveries', u.lap],
      [name + ' • insurance', Math.floor(u.claims)],
      [name + ' • waves', q.rounds],
      [name + ' • headlines', q.chain + 1],
    ]) {
      for (const [level, n] of [1, 3, 5, 10].entries())
        if (score >= n && !(goals[label] >= n)) awards.push(label + ' ' + (level + 1));
      goals[label] = Math.max(goals[label] || 0, score || 0);
    }
    if (q.bossDown) awards.push(bosses[q.chief] + ' trophy');
    if (win && this.mode === 159 + ((day * 17) % 30)) awards.push('Daily ' + day);
    if (win && m.list.length >= 2 && q.team >= 4) awards.push('Team of week ' + Math.floor(day / 7));
    for (const award of awards)
      if (!a.titles.includes(award)) {
        a.titles.push(award);
        a.xp += 25;
      }
    const headline =
      (q.chain >= 0 ? chain[q.chain] : name) +
      ' • ' +
      (win ? 'Authorities call this a success' : 'Committee blames gravity');
    const edition = (a.editions ??= []);
    edition.unshift(headline);
    edition.length = Math.min(12, edition.length);
    const section = document.createElement('details'),
      summary = document.createElement('summary');
    summary.textContent = 'WHY News • ' + headline;
    section.append(summary);
    const report = document.createElement('p');
    report.textContent = [
      ...q.news,
      'WHY Sports • ' +
        u.kos +
        ' KOs, ' +
        u.lap +
        ' objectives. ' +
        q.shots +
        ' special shots across the crew.',
      ...awards.slice(0, 4),
    ].join(' / ');
    section.append(report);
    document.getElementById('ovXp').append(section);
    const frames = this.samples;
    if (!frames?.length) return;
    const replay = document.createElement('button'),
      save = document.createElement('button');
    replay.textContent = 'Watch last plays';
    save.textContent = 'Save silent replay';
    section.append(replay, save);
    replay.onclick = () => {
      const cv = document.createElement('canvas');
      cv.width = 600;
      cv.height = 330;
      cv.style.width = '100%';
      replay.replaceWith(cv);
      show(cv, frames);
    };
    save.onclick = () => {
      const html =
        '<!doctype html><title>WHY Sports</title><body style="background:#171024"><canvas id="board" width="600" height="330" style="width:100%"></canvas><script>(' +
        show.toString() +
        ')(document.getElementById("board"),' +
        JSON.stringify(frames).replaceAll('<', '\\u003c') +
        ')</script>';
      const link = document.createElement('a');
      link.download = 'why-sports.html';
      link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
  },
};

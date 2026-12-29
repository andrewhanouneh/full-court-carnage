// Challenges are owned by the host. Only the affected client sees its panel.
export function challenge(a, id, quiz) {
  const u = a.m.s.players[id];
  if (u.exam?.until > a.t) return;
  u.exam = { quiz, until: a.t + 7, pick: 0, answer: 1 + ((Math.floor(a.t) + id) % 2) };
  if (quiz) a.m.emit('warp', { to: id, at: [-6, 1, 9] });
}
export function answer(a, id) {
  const u = a.m.s.players[id],
    exam = u.exam;
  if (!exam || exam.until <= a.t) return false;
  if (exam.pick === exam.answer) {
    u.exam = null;
    a.headline(exam.quiz ? 'Released for good dribbling' : 'Boss uninstalled. Mostly.');
    if (a.g.boss && !a.g.boss.dead) {
      a.g.boss.stun = 2;
      a.g.damage(a.g.boss, Math.ceil(a.g.boss.max * 0.12), { by: id, label: 'Technical support' });
    }
  } else {
    exam.until -= 1;
    a.warn('fridge', a.who(id).pos.clone(), 2, 1, 12);
  }
  return true;
}
export function appeals(a) {
  const { m, t, g } = a,
    q = a.s.why;
  if (q.game !== 21) return;
  if (m.host && q.chief === 2 && t >= (a.sampleAt || 0)) {
    a.sampleAt = t + 0.16;
    for (const [id, p] of m.list) {
      const h = ((a.filmStrip ??= {})[id] ??= []);
      h.push(p.pos.toArray());
      if (h.length > 22) h.shift();
    }
  }
  const u = m.me,
    e = u.exam;
  if (u.rewind && t < u.rewind.end) {
    const { frames, end } = u.rewind;
    const i = Math.min(frames.length - 1, Math.floor((end - t) * 16));
    g.player.pos.set(...frames[i]);
    g.player.vel.set(0, 0, 0);
  }
  if (!e || e.until <= t) {
    a.challengeBox?.remove();
    return;
  }
  if (e.quiz) {
    g.player.pos.x = Math.max(-8, Math.min(-4, g.player.pos.x));
    g.player.pos.z = Math.max(7, Math.min(11, g.player.pos.z));
  }
  const box = (a.challengeBox ??= document.createElement('aside'));
  if (!box.isConnected) {
    box.style.cssText =
      'position:fixed;top:26%;left:50%;transform:translateX(-50%);width:min(410px,88vw);padding:16px;text-align:center;background:#121637f2;color:#fff;border:3px solid #ffde52;border-radius:16px;z-index:7;pointer-events:none;font:bold 16px/1.6 system-ui';
    document.body.append(box);
  }
  const options = e.quiz
    ? ['A whistle', 'A brick', 'A pumpkin']
    : ['Sell my shoes', 'Double enemy HP', 'Erase lunch'];
  options[e.answer] = e.quiz ? 'A basketball' : 'Uninstall boss';
  const header = document.createElement('strong');
  header.textContent =
    (e.quiz ? 'DETENTION • What goes through a hoop?' : 'SYSTEM • Boss permissions') +
    '  ' +
    Math.ceil(e.until - t) +
    's';
  box.replaceChildren(header);
  options.forEach((text, i) => {
    const line = document.createElement('div');
    line.textContent = text;
    if (i === e.pick) line.style.cssText = 'background:#ffde52;color:#121637';
    box.append(line);
  });
  box.append('J select • L confirm');
}

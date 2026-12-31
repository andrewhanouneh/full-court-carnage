// Helpers for the disposable two-client boss tests in livewire-online.cjs.
const assert = require('node:assert/strict');

// Evaluated in the test page. Walk the two human seats out of the crossfire
// at spawn. The bots still have to break every plate and beat the giant.
function armRopes(knockout) {
  window.swings = {};
  const g = __FCC;
  g.manual = true;
  window.clock = setInterval(() => {
    if (g.state !== 'play') return;
    steer();
    g.step(0.032);
  }, 32);
  function steer() {
    const m = g.mad,
      q = m?.s.planet;
    if (q?.j !== 5 || !q.crew[m.id]) return;
    const me = q.crew[m.id],
      jumper = knockout === 1 ? 0 : 1;
    const dir = q.limit === 4 && Math.floor(m.t / 7) % 2 ? -1 : 1;
    const dx = (q.size.x * (m.id === 0 ? 0.08 : 0.65) - me.x) * dir;
    const dz = (q.size.z * (m.id === 0 ? 0.77 : 0.47) - me.z) * dir;
    g.input.set('back', dz > 0.7);
    g.input.set('fwd', dz < -0.7);
    g.input.set('left', dx < -0.7);
    g.input.set('right', dx > 0.7);
    const run = (window.swings[m.apoc.mode] ??= { counts: [], attempts: [], cleared: 0, progress: [] });
    const r = q.ropes,
      b = q.crew[jumper];
    if (knockout >= 0 && q.crew[knockout].ghost) {
      const amount = q.crew[knockout].soul;
      if (!run.progress.includes(amount)) run.progress.push(amount);
    }
    if (!r) return;
    if (m.id === 0 && r.lanes.length === 2 && knockout >= 0 && !run.out) {
      const victim = q.crew[knockout];
      if (!victim.ghost) m.orbit.hurt(victim, 9999);
      if (victim.ghost) run.out = { time: m.t, hops: victim.hops || 0 };
    }
    if (!run.counts.includes(r.lanes.length)) run.counts.push(r.lanes.length);
    run.cleared = Math.max(run.cleared, b.hops || 0);
    if (m.id !== jumper) return;
    for (const lane of r.lanes) {
      const eta = lane.launch + (Math.hypot(b.x - r.x, b.z - r.z) * r.duration) / r.reach - m.t;
      if (eta > 0 && eta < 0.41 && !(lane.touched & (1 << jumper)) && !run.attempts.includes(lane.launch)) {
        run.attempts.push(lane.launch);
        g.input.set('jump', true);
        g.input.set('jump', false);
      }
    }
  }
}

async function comeback(pages, all, wait, mode, id) {
  const p = pages[id],
    touch = id === 1;
  const state = await p.evaluate(() => {
    const m = __FCC.mad,
      b = m.s.planet.crew[m.id];
    return { role: b.role, revives: b.revives, tip: document.querySelector('#whyTicker').textContent };
  });
  const mapped = await p.evaluate(() => {
    const g = __FCC,
      actions = [];
    for (const type of ['standard controller', 'DualSense']) {
      g.input.setPad(true, type);
      g.render();
      actions.push(document.querySelector('#whyLive').textContent);
      g.input.setPad(false);
    }
    g.render();
    return actions;
  });
  assert.match(mapped[0], /\bRT\b/);
  assert.match(mapped[1], /\bR2\b/);
  const button = (action) => p.locator('#touch [data-a=' + action + ']');
  if (touch) {
    assert.equal(await button('fire').innerText(), 'ASUSTAR');
    assert.equal(await button('change').innerText(), 'ROL');
    assert(!(await button('jump').isVisible()));
    await button('change').tap();
  } else await p.keyboard.press('j');
  await wait(({ id, role }) => __FCC.mad.s.planet.crew[id].role === (role + 1) % 10, {
    id,
    role: state.role,
  });
  const newTip = await p.evaluate(() => {
    __FCC.render();
    return document.querySelector('#whyTicker').textContent;
  });
  assert.notEqual(newTip, state.tip);
  // Hold the actual control through four haunts. Never set soul, back or
  // revives, and never call the revive method from the test.
  let release;
  if (touch) {
    const touchEvent = await p.context().newCDPSession(p);
    const box = await button('fire').boundingBox();
    await touchEvent.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    release = async () => {
      await touchEvent.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touchEvent.detach();
    };
  } else {
    await p.keyboard.down('h');
    release = () => p.keyboard.up('h');
  }
  try {
    await wait(
      ({ id, before }) => {
        const b = __FCC.mad.s.planet.crew[id];
        return !b.ghost && b.revives === before + 1 && b.soul === 4;
      },
      { id, before: state.revives },
    );
  } finally {
    await release();
  }
  const both = await all((id) => {
    const m = __FCC.mad,
      b = m.s.planet.crew[id];
    __FCC.render();
    return [
      b.hops || 0,
      b.hp > 0,
      m.t < b.back,
      document.body.classList.contains('whyGhost'),
      document.querySelector('#touch [data-a=fire]').textContent,
      document.querySelector('#touch [data-a=change]').textContent,
    ];
  }, id);
  const run = await pages[0].evaluate((mode) => window.swings[mode], mode);
  assert.deepEqual(run.progress, [0, 1, 2, 3]);
  for (const row of both) assert.deepEqual(row, [run.out.hops, true, true, false, 'SHOOT', 'NEXT']);
  console.log(
    'PASS role switch, four haunts, early return and button reset',
    mode,
    touch ? 'touch' : 'keyboard',
  );
}
async function quitGhost([host, guest], mode) {
  await guest.locator('#touch [data-a=pause]').tap();
  await guest.locator('#bQuit').tap();
  await guest.waitForFunction(() => __FCC.state === 'menu' && !__FCC.net.on);
  assert.deepEqual(
    await guest.evaluate(() => [
      document.body.classList.contains('whyGhost'),
      document.querySelector('#whyLive') === null,
      document.querySelector('#touch [data-a=fire]').textContent,
      document.querySelector('#touch [data-a=change]').textContent,
    ]),
    [false, true, 'SHOOT', 'NEXT'],
  );
  await host.waitForFunction(
    () => __FCC.net.links.size === 0 && Number.isInteger(__FCC.net.mates.get(1)?.bot),
  );
  console.log('PASS guest left as a ghost, restored controls, host got substitute', mode);
}
module.exports = { armRopes, comeback, quitGhost };

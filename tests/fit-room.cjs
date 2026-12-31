// Real host and guest inputs. Only the loose part and the length of
// chapter one are staged, keeping the other six pilots in the simulation.
const assert = require('node:assert/strict');
module.exports = async ({ pages, all, wait, mode }) => {
  const [host, guest] = pages;
  const draw = async (p, shot) => {
    await p.evaluate(() => __FCC.render());
    if (shot && process.env.SNAP)
      await p.screenshot({ path: process.env.SNAP + '/fit-' + mode + '-' + shot + '.jpg', quality: 90 });
  };
  const labels = (p) =>
    p.evaluate(() => {
      const o = __FCC.mad.orbit;
      o.view.hud.tick(o, o.view.world.cam);
    });
  await host.evaluate(() => {
    const o = __FCC.mad.orbit,
      q = o.q,
      b = q.crew[1];
    q.goal = 100;
    b.rig.cargo = 0;
    q.scrap.unshift({ x: b.x, z: b.z, id: ++q.serial, k: 4, at: o.t });
  });
  await wait(() => __FCC.mad.orbit.q.crew[1]?.rig.cargo === 4);
  const before = await guest.evaluate(() => __FCC.mad.orbit.q.crew[1].rig.kit);
  await draw(guest, 'pickup');
  assert.match(await guest.innerText('.edNews'), /Resorte · Kit . Soldar/);
  await labels(host);
  assert.doesNotMatch(await host.innerText('.edNews'), /Found Spring|Resorte|K socket/);
  const open = async () => {
    await guest.locator('#edActions').tap();
    await labels(guest);
    const action = guest.locator('#edTray .edGrid button').nth(8);
    assert.match(await action.innerText(), /Soldar[\s\S]*Resorte/i);
    await action.tap();
    await wait(() => __FCC.mad.orbit.q.crew[1]?.edit?.page === 6);
  };
  await open();
  await draw(guest, 'preview');
  assert.match(await guest.innerText('.edTool'), /Soldar Resorte/);
  {
    const card = await guest.locator('.edTool').boundingBox();
    assert(
      card && card.x >= 0 && card.x + card.width <= 390 && card.y + card.height < 810 * 0.36,
      'picker clears vehicle on phone',
    );
  }
  assert.match(await guest.innerText('#touch [data-a=use]'), /SOLDAR/);
  assert.match(await guest.innerText('#touch [data-a=act]'), /SALIR/);
  assert.deepEqual(await host.evaluate(() => __FCC.mad.orbit.q.crew[1].rig.kit), before);
  await guest.locator('#touch [data-a=act]').tap();
  await wait(() => !__FCC.mad.orbit.q.crew[1]?.edit);
  await labels(guest);
  await open();
  await labels(guest);
  const first = await guest.evaluate(() => __FCC.mad.orbit.q.crew[1].edit.slot);
  await guest.locator('#touch [data-a=change]').tap();
  await wait((first) => __FCC.mad.orbit.q.crew[1]?.edit?.slot !== first, first);
  await draw(guest, 'swap');
  const target = await guest.evaluate(() => __FCC.mad.orbit.q.crew[1].edit.slot);
  assert(target < before.length);
  await guest.locator('#touch [data-a=use]').tap();
  await wait((target) => {
    const b = __FCC.mad.orbit.q.crew[1];
    return !b.edit && b.fit?.part === 4 && b.rig.kit[target] === 4;
  }, target);
  const after = before.slice();
  after[target] = 4;
  for (const [kit, cargo] of await all(() => {
    const b = __FCC.mad.orbit.q.crew[1];
    return [b.rig.kit, b.rig.cargo];
  }))
    assert.deepEqual([kit, cargo], [after, before[target]]);
  await draw(guest, 'welded');
  console.log(
    'PASS guest scrap pickup, Spanish controls, 3D preview, cancel, select, shared weld, retained part',
    mode,
  );
  await host.evaluate(() => {
    __FCC.mad.orbit.q.crew[0].rig.cargo = 5;
  });
  await host.keyboard.press('9');
  await wait(() => __FCC.mad.orbit.q.crew[0].edit?.page === 6);
  await draw(host, 'desktop');
  assert.match(await host.innerText('.edTool'), /Weld Magnet/);
  const card = await host.locator('.edTool').boundingBox();
  assert(card && card.x >= 0 && card.y + card.height < 810 * 0.36, 'picker clears vehicle on desktop');
  await host.keyboard.press('e');
  await wait(() => __FCC.mad.orbit.q.crew[0]?.fit?.part === 5);
  console.log('PASS host keyboard fit visible on guest', mode);
};

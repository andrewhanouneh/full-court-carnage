// Synthetic clocks only. Browser tests exercise normal quit and lost tabs.
import assert from 'node:assert/strict';
import { Presence } from '../src/disasterPresence.js';

function wire(host) {
  const counts = { pings: 0, dropped: 0, closed: 0, lost: 0 };
  const ch = { bufferedAmount: 0 },
    x = {
      last: 90,
      conn: {
        dataChannel: ch,
        close() {
          counts.closed++;
        },
      },
    };
  const net = {
    peer: {},
    on: true,
    host,
    g: { tourConfig: { league: { mode: 255 } } },
    mates: new Map([[1, x]]),
    links: new Map([[x.conn, x]]),
    drop(p) {
      counts.dropped++;
      assert.equal(p, x);
      this.mates.clear();
    },
    lost(p) {
      assert.equal(p, this.peer);
      counts.lost++;
    },
    to(p, m) {
      assert.equal(x, p);
      assert.equal(m.t, 'present');
      counts.pings++;
    },
    send(m) {
      assert.equal(m.t, 'present');
      counts.pings++;
    },
  };
  const beat = new Presence(net);
  Object.assign(beat, { last: 0, tickAt: 0, peer: net.peer });
  return { beat, net, counts, ch, x };
}
{
  const { beat, net, counts, x, ch } = wire(true);
  beat.tick(100);
  assert.equal(counts.pings, 1);
  ch.bufferedAmount = 60000;
  beat.tick(1100);
  assert.equal(counts.pings, 1);
  net.g.tourConfig.league.mode = 17;
  for (let t = 2100; t <= 32100; t += 1000) beat.tick(t);
  assert.equal(counts.dropped, 0);
  // Switching back to the new event after a long legacy lobby starts
  // fresh. Sleep/wake must grant the same grace period.
  net.g.tourConfig.league.mode = 255;
  beat.tick(33100);
  assert.equal(x.last, 33100);
  beat.tick(76100);
  assert.equal(x.last, 76100);
  for (let i = 1; i < 12; i++) beat.tick(76100 + i * 1000);
  assert.equal(counts.dropped, 0);
  beat.tick(88100);
  beat.tick(89100);
  assert.deepEqual([counts.closed, counts.dropped, net.links.size], [1, 1, 0]);
}
{
  const { beat, net, counts } = wire(false);
  beat.tick(500);
  beat.tick(20000);
  for (let t = 1; t < 12; t++) beat.tick(20000 + t * 1000);
  assert.equal(counts.lost, 0);
  const old = net.peer;
  net.peer = {};
  beat.tick(32000);
  assert.equal(counts.lost, 0, 'A callback for a retired channel must not tear down another room');
  net.peer = old;
  beat.tick(33000);
  assert.equal(counts.lost, 1);
}
console.log('Presence grace, suspended tabs, congestion, room transitions and stale timers passed');

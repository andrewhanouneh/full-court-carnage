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
{
  const { beat, x, net, counts } = wire(true);
  x.last = 4;
  beat.kickoff(false, 60100);
  assert(!beat.stale(x, 60101, 20000), 'Time in the lobby cannot cost the guest their seat');
  assert(beat.stale(x, 80100, 20000));
  const robot = { bot: 1, last: 3 };
  net.mates.set(2, robot);
  beat.kickoff(true, 90100);
  assert.equal(robot.last, 3);
  assert(!beat.stale(x, 111100, 20000));
  assert(beat.stale(x, 125100, 20000), 'Warmup has a fixed ceiling');
  x.pendingUntil = 0;
  assert(beat.stale(x, 102100), 'After first picture the usual timeout applies');
  net.cast = (m) => {
    assert.deepEqual(m, { t: 'present', painted: true });
    counts.pings++;
  };
  beat.painted();
  beat.painted();
  assert.equal(counts.pings, 1);
}
{
  const { beat, counts } = wire(false);
  beat.kickoff(true, 1000);
  for (let t = 1100; t < 36000; t += 1000) beat.tick(t);
  assert.equal(counts.lost, 0);
  beat.tick(36100);
  assert.equal(counts.lost, 1);
}
console.log('Classic lobby idle time and per-peer first frame allowance passed');
{
  const { beat, x, net } = wire(true);
  const bot = { bot: 3, last: 12 };
  net.mates.set(3, bot);
  beat.kickoff(false, 1000);
  beat.frame(1400);
  beat.frame(22543);
  assert(!beat.stale(x, 22543, 20000), '21 s blocked render must allow queued input through first');
  assert(!beat.stale(x, 24342, 20000));
  assert(beat.stale(x, 24343, 20000), 'a departed seat expires after the short drain');
  beat.frame(51110);
  assert(beat.stale(x, 51110, 20000), 'repeated stalls cannot renew a silent seat');
  assert.equal(bot.pendingUntil, undefined);
  x.last = 51120;
  beat.frame(72150);
  assert(!beat.stale(x, 72150, 20000));
  x.last = 72200;
  for (let t = 72200; t <= 92200; t += 500) beat.frame(t);
  assert(beat.stale(x, 92200, 20000), 'normal frame timing keeps the original timeout');
  beat.kickoff(true, 100000);
  beat.frame(121000);
  assert.equal(x.pendingUntil, 135000, 'never shorten a longer initial load allowance');
}
console.log('Suspended host drains new input exactly once per packet');
{
  const { beat, x, net } = wire(true);
  net.g.tourConfig = null;
  net.playing = true;
  x.conn.open = true;
  beat.kickoff(false, 100);
  beat.frame(10100);
  beat.frame(20100);
  assert(!beat.seatExpired(x, 20100));
  beat.frame(30300);
  assert(!beat.seatExpired(x, 30300), 'multiple slow frames allow a connected channel to catch up');
  beat.frame(36100);
  assert(beat.seatExpired(x, 36100), 'a silent seat still expires after 36 seconds');
  x.conn.open = false;
  assert(beat.seatExpired(x, 36101));
  beat.kickoff(false, 42000);
  for (let t = 42000; t <= 62000; t += 500) beat.frame(t);
  assert(beat.seatExpired(x, 62000), 'regular play keeps the standard timeout');
}
{
  const { beat, net, ch, counts } = wire(false);
  net.g.tourConfig = null;
  net.playing = true;
  net.up = { open: true, dataChannel: ch };
  beat.kickoff(false, 100);
  beat.tick(990);
  assert.equal(counts.pings, 0);
  beat.tick(1100);
  beat.tick(2100);
  assert.equal(counts.pings, 2, 'sends over existing connection without waiting for renderer');
  beat.motionAt = 3050;
  beat.tick(3100);
  assert.equal(counts.pings, 2, 'normal motion already reported');
  ch.bufferedAmount = 60000;
  beat.tick(4100);
  ch.bufferedAmount = 0;
  net.playing = false;
  beat.tick(5100);
  net.playing = true;
  net.up.open = false;
  beat.tick(6100);
  net.up.open = true;
  net.peer = {};
  beat.tick(7100);
  assert.equal(counts.pings, 2, 'no pings while congested, outside a game, closed or retired');
}
console.log('Classic court guest traffic stays live between frames and silent seats expire on deadline');
{
  const { beat, net, x } = wire(true);
  net.g.tourConfig = null;
  net.playing = x.conn.open = true;
  const bot = { bot: 5 };
  net.mates.set(2, bot);
  beat.kickoff(false, 100);
  beat.openCourt(100);
  assert.equal(bot.openingUntil, undefined);
  assert(!beat.seatExpired(x, 23600));
  for (let i = 0; i < 19; ++i) beat.position(x);
  assert(!beat.seatExpired(x, 60099), '19 updates cannot extend or exhaust startup');
  assert(beat.seatExpired(x, 60100), 'silent startup has a fixed ceiling');
  beat.kickoff(false, 65000);
  beat.openCourt(65000);
  for (let i = 0; i < 20; ++i) beat.position(x);
  assert.equal(x.openingUntil, 0);
  x.last = 67000;
  assert(!beat.seatExpired(x, 86999));
  assert(beat.seatExpired(x, 87000), 'ordinary game timeout resumes');
  beat.openCourt(90000);
  assert(!beat.seatExpired(x, 112000));
  x.conn.open = false;
  assert(beat.seatExpired(x, 112000), 'the allowance is never for a closed channel');
  x.conn.open = true;
  net.g.tourConfig = { league: { mode: 255 } };
  beat.kickoff(true, 120000);
  beat.openCourt(120000);
  assert.equal(x.openingUntil, 0, 'Disaster uses its independent first image acknowledgement');
}
console.log('Cold start deadline, real packet handoff and rematch reset passed');

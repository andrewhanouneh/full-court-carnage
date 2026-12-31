// Real PeerJS data channels, with deterministic game-clock advancement for broad coverage.
// Use LIVE to test the deployed page and its normal matchmaking service.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const count = Number(process.env.PLAYERS || 2);
const accelerated = process.env.REAL !== '1';
const headless = [
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--enable-unsafe-swiftshader',
  '--mute-audio',
  '--disable-audio-output',
  '--disable-audio-input',
];
const errors = [];
let server, browser;
async function run() {
  const { disasters, disasterFor, firstDisaster } = await import('../src/disasterData.js');
  const { machinePlans } = await import('../src/rigLinks.js');
  const dinosaur = machinePlans[7][1];
  const port = process.env.LIVE
    ? ''
    : await new Promise((resolve, reject) => {
        const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
          server = s;
          resolve(s.address().port);
        });
        app.on('error', reject);
      });
  const url =
    process.env.LIVE ||
    pathToFileURL(process.argv[2] || 'dist/index.html').href + '?server=127.0.0.1:' + port;
  const modes = disasters
    .map((_, i) => i + firstDisaster)
    .filter(
      (n) =>
        n >= Number(process.env.START || 254) &&
        n <= Number(process.env.END || 316) &&
        (!process.env.ONLY || process.env.ONLY.split(',').includes(String(n))),
    );
  assert(modes.length > 0);
  const leave = !!process.env.DEPART,
    congestion = !!process.env.BUSY;
  if (leave || congestion) {
    assert(!process.env.LIVE && modes.length === 1 && [254, 255, 286, 290].includes(modes[0]));
    if (leave) assert(count === 4);
    if (congestion) assert(count === 2 && !leave);
  }
  browser = await chromium.launch({ headless: true, args: headless });
  const clients = [];
  const all = (f) => Promise.all(clients.map(f));
  const begin = async (i) => {
    if (process.env.TRACE) console.log('Preparing player', i, Date.now());
    const page = await browser.newPage({ viewport: { width: 580, height: 390 } });
    if (process.env.TRACE)
      page.on('console', (e) => {
        if (e.text().startsWith('Stage ')) console.log('P' + i, e.text().slice(0, 95));
      });
    page.on('pageerror', (e) => {
      console.error('P' + i, e.stack?.slice(0, 480));
      errors.push(e.message);
    });
    page.on('console', (e) => {
      if (e.type() === 'error' || (e.type() === 'warning' && e.text().startsWith('net '))) {
        console.error('P' + i, e.text().slice(0, 165));
        errors.push(e.text());
      }
    });
    page.setDefaultTimeout(48000);
    await page.addInitScript((i) => {
      localStorage.setItem(
        'why-everything-loadout',
        JSON.stringify({ arm: 4 + i, ghostJob: i % 8, forecast: i % 12, mutation: i, slot: 2 }),
      );
    }, i);
    if (process.env.TRACE)
      await page.addInitScript(() => {
        window.checkStages = true;
      });
    if(accelerated) await require('./manual-client.cjs')(page);
    await page.goto(url);
    await page.waitForFunction(() => window.__FCC?.state === 'menu');
    await page.evaluate(
      ({ i, accelerated }) => {
        const g = __FCC;
        if (window.checkStages) {
          const net = g.net;
          console.log('Stage menu', Date.now());
          for (const k of ['status', 'create', 'join', 'accept', 'close']) {
            const f = net[k].bind(net);
            net[k] = (...a) => {
              console.log(
                'Stage ' + k,
                Date.now(),
                k === 'status' ? a[0] || '' : k === 'join' ? a[0].length : 0,
              );
              const r = f(...a);
              if (k === 'join') {
                net.peer?.on('open', () => console.log('Stage guest ready', Date.now()));
                net.peer?.on('error', (e) => console.log('Stage guest error', e.type));
              }
              return r;
            };
          }
        }
        if (accelerated) {
          g.manual = true;
          setInterval(() => {
            if (g.state === 'play') g.step(0.038);
          }, 35);
        }
      },
      { i, accelerated },
    );
    return page;
  };
  for (let i = 0; i < count; i += 2)
    clients.push(
      ...(await Promise.all(Array.from({ length: Math.min(2, count - i) }, (_, n) => begin(i + n)))),
    );
  const [host, guest] = clients;
  const allState = async (fn, arg) => all((p) => p.waitForFunction(fn, arg));
  const local = async (p, key) => p.keyboard.press(key);
  try {
    // Start from the actual event menu, then use room re-selection between rounds.
    await host.evaluate((mode) => {
      document.getElementById('leagueOpen').click();
      const pick = (k, val) => {
        const el = document.getElementById('lp' + k);
        el.value = val;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      pick('mode', mode);
      pick('forecast', 11);
      pick('rate', 0);
      pick('arm', 3);
      pick('slot', 1);
      document.getElementById('whyHost').click();
    }, modes[0]);
    await host.waitForFunction(() => __FCC.net.host && __FCC.net.on);
    const code = await host.evaluate(() => __FCC.net.code);
    for (let i = 1; i < count; i++) {
      const c = clients[i];
      await c.evaluate((mode) => {
        document.getElementById('leagueOpen').click();
        const sel = document.getElementById('lpmode');
        sel.value = mode;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        const btn = document.getElementById('whyJoin');
        if (!btn.offsetWidth) throw Error('Join by code hidden');
        btn.click();
      }, modes[0]);
      await c.locator('#lbIn2').fill(code);
      assert.equal(await c.inputValue('#lbIn2'), code);
      await c.keyboard.press('Enter');
      await c.waitForFunction((n) => __FCC.net.on && __FCC.net.mates.size === n, i);
    }
    await allState((n) => __FCC.net.mates.size === n, count - 1);
    assert.equal(await guest.evaluate(() => __FCC.tourConfig.league.forecast), 0);
    console.log('Connected', count, process.env.LIVE ? 'public' : 'local');
    if (process.env.TRACE)
      await all((p) =>
        p.evaluate(() => {
          const net = __FCC.net;
          const d = (window.__coverage = {
            in: 0,
            out: 0,
            full: 0,
            fragments: 0,
            large: 0,
            webrtc: 0,
            fail: 0,
          });
          const snap = net.snap.bind(net),
            to = net.to.bind(net),
            read = net.fromHost.bind(net);
          net.snap = (m) => {
            d.in++;
            d.last = m.tour?.disasterSeq;
            if (m.tour?.planet) d.full++;
            d.cast = Object.keys(m.tour?.players || {});
            d.map = m.tour?.map;
            d.lg = !!m.tour?.lg;
            return snap(m);
          };
          net.fromHost = (m) => {
            d.webrtc++;
            if (m.t === 'edition') d.fragments++;
            return read(m);
          };
          net.to = (mate, m) => {
            d.out++;
            const n = new TextEncoder().encode(JSON.stringify(m)).length;
            d.large = Math.max(n, d.large);
            return to(mate, m);
          };
        }),
      );
    for (const mode of modes) {
      const z = disasterFor(mode).kind === 'zombies';
      if (mode === 293 || mode === 294)
        await host.evaluate((d) => localStorage.setItem('why-cart-v1', JSON.stringify(d)), dinosaur);
      console.log('Starting', mode);
      await host.evaluate(
        ({ mode, z }) => {
          const g = __FCC;
          if (g.state === 'play') g.gameOver(true);
          if (g.tourConfig.league.mode !== mode) {
            g.tourConfig = { league: { mode, rate: 0, forecast: 11, arm: 3, slot: 1 } };
            g.net.setMode(z ? 'zombies' : 'coop');
          }
          g.net.start();
        },
        { mode, z },
      );
      await allState(
        ({ mode, count }) => {
          const m = __FCC.mad,
            q = m?.s?.planet;
          return (
            __FCC.state === 'play' &&
            m?.apoc?.mode === mode &&
            q?.ticked &&
            m.t > 0.19 &&
            Object.keys(q.crew).length === count &&
            Object.values(q.crew).every((b) => b.signed)
          );
        },
        { mode, count },
      );
      const cc = await all((p) =>
        p.evaluate(
          ({ view, z }) => {
            const g = __FCC,
              o = g.mad.orbit,
              q = o.q;
            if (z !== q.undead || g.mad.z !== z) throw Error('Wrong match kind');
            if (view) g.render();
            g.god = true;
            return [q.crew[1].tool, q.crew[1].role, q.mode, o.slot, q.crew[1].rig.kit.length, q.round];
          },
          { view: accelerated && (mode === modes[0] || process.env.DRAW === '1'), z },
        ),
      );
      for (const [i, row] of cc.entries()) {
        assert.equal(row[0], 5);
        assert.equal(row[1], 1);
        assert.equal(row[2], mode);
        assert.equal(row[3], i ? 2 : 1);
        assert(row[4] > 0);
      }
      await local(guest, 'j');
      await allState(() => __FCC.mad.orbit.q.crew[1].tool === 6);
      if (mode === modes[0] || mode === 255 || mode === 291 || mode === 294) {
        const initial = await host.evaluate(() => __FCC.mad.orbit.q.crew[1].x);
        await guest.keyboard.down('d');
        await host.waitForFunction((x) => __FCC.mad.orbit.q.crew[1].x > x + 0.28, initial);
        await guest.keyboard.up('d');
        await guest.keyboard.down('h');
        await allState(() => __FCC.mad.orbit.q.crew[1].shots > 0);
        await guest.keyboard.up('h');
      }
      if ([293, 294].includes(mode)) {
        await host.evaluate(() => {
          const q = __FCC.mad.orbit.q;
          for (const b of Object.values(q.crew)) {
            b.vx = 0;
            b.vz = 0;
            b.x = 0;
            b.z = 0;
            b.h = 0;
            b.shield = 100;
            if (b.id) {
              b.ride = false;
              b.park = { x: 15, z: 15, h: 0 };
            }
          }
        });
        await all((p) => local(p, '8'));
        await allState(() => Object.values(__FCC.mad.orbit.q.crew).every((b) => b.edit?.id === 0));
        await local(guest, 'j');
        await allState(() => __FCC.mad.orbit.q.crew[1].edit.slot === 1);
        await host.keyboard.down('a');
        await guest.keyboard.down('d');
        await allState(() => {
          const q = __FCC.mad.orbit.q;
          return q.crew[1].builds > 0 && q.crew[0].builds > 0 && q.crew[0].rig.rev >= 3;
        });
        await host.keyboard.up('a');
        await guest.keyboard.up('d');
        await all((p) => local(p, 'l'));
        await allState(() => Object.values(__FCC.mad.orbit.q.crew).every((b) => !b.edit));
        // Every guest climbs into the same live edited machine. Exercise the actual
        // station controls and the capacity loss path on every receiver.
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim,
            q = s.q,
            b = q.crew[0];
          if (b.rig.kit.filter((k) => k === 25).length < 7) throw Error('Dinosaur missing');
          for (const v of Object.values(q.crew)) {
            Object.assign(v, { vx: 0, vz: 0, x: 0, z: 0, h: 0, ride: !v.id, shield: s.t + 99, ghost: false });
          }
        });
        const riders = clients.slice(1);
        await Promise.all(riders.map((p) => local(p, 'r')));
        await allState((n) => {
          const crew = Object.values(__FCC.mad.orbit.q.crew).filter((b) => b.id);
          return (
            crew.length === n - 1 &&
            crew.every((b) => b.seat === 0) &&
            new Set(crew.map((u) => u.seatMount)).size === n - 1
          );
        }, count);
        await Promise.all(riders.map((p, i) => (i % 2 === 0 ? local(p, 'k') : Promise.resolve())));
        await allState(() => __FCC.mad.orbit.q.crew[1].station === 1);
        await local(guest, 'k');
        await allState(() => __FCC.mad.orbit.q.crew[1].station === 2);
        await local(guest, 'k');
        await allState(() => __FCC.mad.orbit.q.crew[1].station === 3);
        await local(guest, 'e');
        await allState(() => __FCC.mad.orbit.q.crew[0].rig.stompAt > 0);
        const old = await host.evaluate(() => __FCC.mad.orbit.q.crew[1].shots);
        await guest.keyboard.down('h');
        await allState((n) => __FCC.mad.orbit.q.crew[1].shots > n, old);
        await guest.keyboard.up('h');
        await host.evaluate((n) => {
          const r = __FCC.mad.orbit.sim.q.crew[0].rig;
          let free = n - 2;
          for (let i = 0; i < r.kit.length; i++)
            if (r.kit[i] === 25 && free-- <= 0) r.health[i] = r.kit[i] = 0;
        }, count);
        await allState((n) => {
          const q = __FCC.mad.orbit.q,
            passengers = Object.values(q.crew).filter((b) => b.seat === 0);
          return (
            passengers.length === n - 2 && passengers.every((u) => q.crew[0].rig.kit[u.seatMount] === 25)
          );
        }, count);
        await local(host, 'r');
        // With only two pilots the seat was already gone. Wait for the
        // driver's exit input itself to be processed before staging a landing.
        await allState(() => {
          const crew = __FCC.mad.orbit.q.crew;
          return !crew[0].ride && Object.values(crew).every((b) => b.seat == null);
        });
        // Crew stations are separate from the Personal Gravity landing mechanic.
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim,
            q = s.q,
            u = q.crew[0],
            b = q.crew[1];
          Object.assign(u, { x: 0, z: 0, h: 0, ride: true, v: 0, vx: 0, vz: 0, park: null });
          Object.assign(b, { x: 0, z: 0, h: 1.15, v: -5, vx: 0, vz: 0, power: [4], ride: false });
        });
        await allState(() => __FCC.mad.orbit.q.crew[1].deck?.owner === 0);
        await host.keyboard.down('d');
        await allState(() => {
          const q = __FCC.mad.orbit.q;
          return q.crew[0].x > 0.75 && q.crew[1].x > 0.5 && q.crew[1].deck?.owner === 0;
        });
        await host.keyboard.up('d');
        await guest.keyboard.press('Space');
        await allState(() => !__FCC.mad.orbit.q.crew[1].deck && __FCC.mad.orbit.q.crew[1].h > 1.32);
        console.log('Co-edit, board, stomp, gun, seat loss, evacuation and moving roof passed', count);
      }
      if (mode === 255 || mode === 296) {
        await host.evaluate(() => {
          const g = __FCC,
            s = g.mad.orbit.sim,
            b = s.q.crew[1];
          g.god = s.g.god = false;
          b.hp = 1;
          b.shield = 0;
          b.power = [];
          s.hurt(b, 100);
          g.god = true;
        });
        await allState(() => __FCC.mad.orbit.q.crew[1].ghost);
        await guest.keyboard.down('h');
        await allState(() => __FCC.mad.orbit.q.crew[1].soul > 0);
        await guest.keyboard.up('h');
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim;
          s.q.crew[1].back = s.t;
        });
        await allState(() => __FCC.mad.orbit.q.crew[1].revives > 0);
      }
      if ([262, 263].includes(mode)) {
        const secret = await host.evaluate(() => __FCC.mad.orbit.sim.secret);
        assert.equal(secret[0], 11);
        for (let i = 1; i < count; i++) assert.equal(secret[i], i);
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim;
          s.q.game.private = s.t + 0.12;
        });
        await allState((n) => __FCC.mad.orbit.q.events >= n, count);
      }
      if (mode === 291 || mode === 292) {
        await guest.keyboard.press('x');
        await allState(() => __FCC.mad.orbit.q.crew[1].candidate === 0);
        await guest.keyboard.press('x');
        await allState(() => __FCC.mad.orbit.q.crew[1].candidate === 1);
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim;
          s.q.election = s.t;
        });
        await allState(() => __FCC.mad.orbit.q.city.mayor === 1);
      }
      if ([254, 255, 286, 290].includes(mode)) {
        const before = cc[0][5];
        if (congestion) {
          // Simulate a full send buffer for one guest through the first tick
          // of a new level. Shorten the ballot so periodic saving cannot mask it.
          await guest.evaluate(() => {
            const game = __FCC.mad.orbit;
            game.saveAt = game.t + 90;
            window.written = [];
            const save = game.save.bind(game);
            game.save = () => {
              window.written.push([game.q.round, !!game.q.intermission]);
              save();
            };
          });
          await host.evaluate(() => {
            const m = __FCC.net.mates.get(1);
            const ch = m.conn.dataChannel;
            Object.defineProperty(ch, 'bufferedAmount', { value: 60000, configurable: true });
            window.releaseBuffer = () => {
              delete ch.bufferedAmount;
            };
          });
        }
        await host.evaluate(() => {
          const s = __FCC.mad.orbit.sim;
          s.score(s.q.crew[0], s.q.goal);
        });
        if (congestion) {
          await host.waitForFunction(() => __FCC.mad.orbit.q.intermission > 0);
          await host.evaluate(() => {
            const s = __FCC.mad.orbit.sim;
            s.q.intermission = s.t;
          });
          await host.waitForFunction((n) => __FCC.mad.orbit.q.round === n + 1, before);
          assert.equal(await guest.evaluate(() => __FCC.mad.orbit.q.round), before);
          await host.evaluate(() => window.releaseBuffer());
          await guest.waitForFunction(
            (n) => __FCC.mad.orbit.q.round === n + 1 && window.written.length > 0,
            before,
          );
          const report = await guest.evaluate(() => {
            const o = __FCC.mad.orbit;
            return [
              window.written[0],
              JSON.parse(localStorage.getItem('why-everything-v1-' + o.slot + '-guest')).records[
                o.q.saveIndex
              ],
            ];
          });
          assert.deepEqual(report, [[before + 1, false], 1]);
          console.log('Missed ballot and first next-level full update, recovered new round and guest save');
        } else {
          await allState(() => __FCC.mad.orbit.q.intermission > 0);
          const pick = await host.evaluate(() => __FCC.mad.orbit.q.poll[1]);
          await local(guest, '2');
          await allState(() => __FCC.mad.orbit.q.crew[1].pick === 1);
          if (leave) {
            const other = clients.slice(2);
            await Promise.all(other.map((p) => local(p, '1')));
            await allState(() => {
              const q = __FCC.mad.orbit.q;
              return q.crew[2].pick === 0 && q.crew[3].pick === 0;
            });
            await allState(() => {
              const o = __FCC.mad.orbit;
              return (
                JSON.parse(localStorage.getItem('why-everything-v1-' + o.slot + (o.m.host ? '' : '-guest')))
                  .records[o.q.saveIndex] === 1
              );
            });
            clients.splice(2);
            if (process.env.DEPART === 'quit')
              await Promise.all(other.map((p) => p.evaluate(() => __FCC.net.close())));
            await Promise.all(other.map((p) => p.close()));
            // Let the vote run naturally, including the emergency path where
            // the tab vanishes without a WebRTC close notification.
          } else {
            await host.evaluate(() => {
              const s = __FCC.mad.orbit.sim;
              s.q.intermission = s.t;
            });
          }
          await allState(
            (n) => __FCC.mad.orbit.q.round === n + 1 && __FCC.mad.orbit.q.crew[1].signed,
            before,
          );
          await allState(
            (i) => __FCC.mad.orbit.q.forecast?.id === i || __FCC.mad.orbit.q.disaster === i,
            pick,
          );
          if (leave) {
            await allState(() => {
              const q = __FCC.mad.orbit.q;
              return Object.values(q.crew).filter((b) => !b.left).length === 2;
            });
            console.log('Two departures, saved copies and majority recalculation passed', mode);
          }
        }
      }
      // Inject a goal-line state to exercise final authority and personal records on each peer.
      const expected = await host.evaluate(() => {
        const s = __FCC.mad.orbit.sim,
          q = s.q;
        if (q.saveIndex >= 0) q.chapter = q.total - 1;
        if (q.type === 'party' && q.index === 2) q.game.rollers = Object.keys(q.crew).map(Number);
        s.score(q.crew[1], q.goal);
        return Object.values(q.crew)
          .filter((b) => !b.left)
          .map((b) => !q.race || (q.teamGame ? b.side === 1 : b.id === 1));
      });
      await allState(
        () => __FCC.state === 'over' && document.querySelector('#edition20') && __FCC.mad.orbit.q.finished,
      );
      const result = await all((p) =>
        p.evaluate(() => {
          const o = __FCC.mad.orbit;
          const own = localStorage.getItem('why-everything-v1-' + o.slot);
          const save = JSON.parse(
            localStorage.getItem('why-everything-v1-' + o.slot + (o.m.host ? '' : '-guest')),
          );
          if (!o.m.host && own) throw Error('Guest overwrote host slot');
          return [o.m.won, save.wins, o.q.winners.join(','), o.q.top];
        }),
      );
      assert.deepEqual(
        result.map((r) => r[0]),
        expected,
      );
      for (const row of result) assert.deepEqual(row.slice(1), result[0].slice(1));
      if (leave) {
        if (process.env.DEPART === 'quit') await host.evaluate(() => __FCC.net.close());
        await host.close();
        clients.shift();
        await guest.waitForFunction(() => !__FCC.net.on && !__FCC.net.playing && __FCC.mad.orbit.hostLeft);
        assert.equal(
          await guest.evaluate(() => JSON.parse(localStorage.getItem('why-everything-v1-2-guest')).wins),
          2,
        );
        assert.equal(await guest.innerText('#bAgain'), 'Set up another game');
        console.log('Host gone, guest has saved results');
      }
      if (mode === modes[0]) {
        await guest.locator('#edition20 button').evaluate((el) => el.click());
        await guest.waitForFunction(
          () => document.querySelector('#reel20')?.open && __FCC.mad.orbit.tv.renderer?.info.render.calls > 0,
        );
        for (let i = 0; i < 4; i++)
          await guest.selectOption('#reel20 > div:first-child select:first-of-type', String(i));
        await guest.locator('#reel20 nav button').evaluate((el) => el.click());
        await guest.waitForFunction(() =>
          document.querySelector('#reel20 a')?.href.startsWith('data:image/png'),
        );
        assert.equal(await guest.locator('#reel20 figure canvas').evaluate((e) => e.width), 1080);
        await guest.locator('#reel20 figure button').evaluate((el) => el.click());
        await guest.locator('#reel20 > div:first-child button:last-of-type').evaluate((el) => el.click());
        await guest.waitForFunction(() => !document.querySelector('#reel20'));
        if (leave) {
          await guest.locator('#bAgain').evaluate((b) => b.click());
          await guest.waitForFunction(
            (n) =>
              __FCC.state === 'menu' &&
              document.querySelector('#festival')?.open &&
              +document.querySelector('#lpmode').value === n,
            mode,
          );
          assert.equal(await guest.evaluate(() => __FCC.net.presence.timer), null);
          console.log('Replay available and room teardown clean during rematch');
        }
      }
      assert.deepEqual(errors, []);
      console.log('Disaster room', mode, count, z ? 'Z' : 'M', 'verified');
    }
  } catch (e) {
    await all(async (p) =>
      console.error(
        'state',
        await p
          .evaluate(() => {
            const g = __FCC,
              m = g.mad,
              o = m?.orbit,
              q = o?.q;
            return [
              g.state,
              g.net.on,
              g.net.id,
              g.net.playing,
              window.__coverage,
              m?.orbit?.wire?.seq,
              m?.t,
              q?.mode,
              q?.round,
              q?.events,
              q?.progress,
              q?.finished,
              q?.news,
              Object.values(q?.crew || {}).map((b) => [
                b.id,
                b.signed,
                b.edit?.id,
                b.tool,
                b.ghost,
                b.shots,
                b.candidate,
                b.x,
              ]),
              document.querySelector('#lbMsg')?.textContent,
            ];
          })
          .catch(() => null),
      ),
    );
    throw e;
  }
}
run()
  .then(
    () => {
      console.log('ALL PASSED');
    },
    (e) => {
      console.error(e);
      process.exitCode = 1;
    },
  )
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });

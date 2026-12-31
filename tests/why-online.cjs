// Real PeerJS clients with local matchmaking. Use the muted, disposable
// Linux runner. The server binds to loopback and stops with this test.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  assert(process.platform === 'linux' && require('node:fs').existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
  let server, browser;
  try {
    const port = await new Promise((resolve, reject) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        resolve(s.address().port);
      });
      app.on('error', reject);
    });
    browser = await chromium.launch({
      headless: true,
      args: [
        '--mute-audio',
        '--disable-audio-output',
        '--disable-audio-input',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--enable-unsafe-swiftshader',
      ],
    });
    const errors = [];
    const url =
      pathToFileURL(process.argv[2] || 'dist/full-court-carnage.html').href + '?server=127.0.0.1:' + port;
    async function client() {
      const page = await browser.newPage({ viewport: { width: 650, height: 410 } });
      page.on('pageerror', (e) => {
        console.error(e);
        errors.push(e.message);
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.error(msg.text().slice(0, 250));
          errors.push(msg.text());
        }
      });
      page.setDefaultTimeout(48000);
      if(process.env.MANUAL) await require('./manual-client.cjs')(page);
      await page.goto(process.env.LIVE || url);
      await page.waitForFunction(() => window.__FCC?.state === 'menu');
      if(process.env.MANUAL) await page.evaluate(()=>{
        __FCC.manual=true;
        setInterval(()=>{if(__FCC.state==='play') __FCC.step(.032)},29);
      });
      return page;
    }
    const host = await client(),
      guest = await client();
    await host.evaluate(() => __FCC.net.create());
    await host.waitForFunction(() => __FCC.net.on);
    await guest.evaluate((code) => __FCC.net.join(code), await host.evaluate(() => __FCC.net.code));
    await guest.waitForFunction(() => __FCC.net.on && __FCC.net.mates.size === 1);
    console.log('Room connected');
    const clients = [host, guest];
    for (let j = 2; j < Number(process.env.PLAYERS || 2); j++) {
      const p = await client();
      await p.evaluate((code) => __FCC.net.join(code), await host.evaluate(() => __FCC.net.code));
      await p.waitForFunction((j) => __FCC.net.mates.size === j, j);
      clients.push(p);
    }
    const all = (f) => Promise.all(clients.map(f));
    for (const mode of Array.from({ length: 237 }, (_, i) => i + 17).filter(
      (n) =>
        n >= +(process.env.START || 17) &&
        n <= +(process.env.END || 253) &&
        (!process.env.ONLY || process.env.ONLY.split(',').includes(String(n))),
    )) {
      if (mode === 235 || mode === 236) {
        await guest.evaluate(() =>
          localStorage.setItem(
            'why-cart-v1',
            JSON.stringify({
              kit: [0, 4, 0, 7, 1, 10, 1, 7, 11, 12, 13],
              frame: [114, 164, 3],
              pose: [
                [-100, 100],
                [0, 100],
                [100, 100],
                [100, 0],
                [100, -100],
                [0, -100],
                [-100, -100],
                [-100, 0],
                [-190, 175],
                [0, -206],
                [170, 155],
              ].map(([x, z], i) => [x, z, 95, i === 10 ? 25 : 0]),
            }),
          ),
        );
      }
      await host.evaluate((mode) => {
        const g = __FCC;
        if (g.state === 'play') g.gameOver(true);
        const kind =
          mode >= 213
            ? mode === 214 || (mode > 214 && mode <= 244 && mode % 2 === 0) || (mode >= 245 && mode !== 252)
              ? 'zombies'
              : 'coop'
            : mode >= 205
              ? [206, 208, 210, 211].includes(mode)
                ? 'zombies'
                : 'coop'
              : mode >= 159
                ? mode >= 198 || mode === 190 || (mode >= 174 && mode <= 188)
                  ? 'zombies'
                  : [162, 163, 166, 167, 168, 170, 172].includes(mode)
                    ? 'versus'
                    : 'coop'
                : mode >= 85
                  ? (mode >= 97 && mode <= 107) || (mode >= 138 && ![153, 155, 157].includes(mode))
                    ? 'zombies'
                    : (mode >= 108 && mode <= 121) || [85, 86, 88, 90, 91, 95, 153].includes(mode)
                      ? 'versus'
                      : 'coop'
                  : mode >= 65
                    ? [66, 82, 84].includes(mode) || (mode >= 74 && mode <= 79)
                      ? 'zombies'
                      : mode === 83 || (mode >= 67 && mode <= 73)
                        ? 'versus'
                        : 'coop'
                    : mode >= 52 && mode !== 63
                      ? 'zombies'
                      : mode >= 42 && mode <= 51
                        ? 'versus'
                        : 'coop';
        g.tourConfig = {
          league: {
            mode,
            place: mode % 15,
            ride: mode % 12,
            arm: mode % 20,
            boss: 12 + (mode % 12),
            rate: 0,
            mutation: 0,
            work: [0, 1, 2, 0, 1, 13, 16, 22, 2, 0, 3],
          },
        };
        g.net.setMode(kind);
        g.net.start();
      }, mode);
      if(process.env.TRACE)console.log('Launching',mode);
      await all((p) =>
        p.waitForFunction(
          (mode) => __FCC.state === 'play' && __FCC.mad?.apoc?.mode === mode && __FCC.mad.t > 0.2,
          mode,
        ),
      ).catch(async e=>{
        console.error('Events on each client', JSON.stringify(await all(p=>p.evaluate(()=>{
           const g=__FCC,n=g.net
           return [n.id,n.on,n.host,n.playing,n.mates.size,n.links.size,g.state,g.t,g.paused,g.mad?.apoc?.mode,g.mad?.t,g.tourConfig?.league?.mode,document.getElementById('lbMsg').textContent.slice(0,84)]
        }))))
        throw e
      });
      await all((p) =>
        p.evaluate(() => {
          const g = __FCC;
          g.god = true;
          g.paused = false;
          g.eggQ = [];
          g.spawnT = 100;
        }),
      );

      if (mode === 235 || mode === 236) {
        await all((p) =>
          p.waitForFunction(() => {
            const b = __FCC.mad.s.planet.crew[1];
            return (
              b.signed &&
              b.rig.kit.join(',') === '0,4,0,7,1,10,1,7,11,12,13' &&
              b.rig.pose[10][3] === 25 &&
              b.rig.frame[1] === 164 &&
              __FCC.mad.s.planet.crew[0].rig.kit[0] === 2
            );
          }),
        );
        await guest.evaluate(() => __FCC.net.send({ t: 'bonus', op: 'planet', buttons: 4 }));
        await all((p) => p.waitForFunction(() => __FCC.mad.s.planet.crew[1].rig.slot === 1));
        await host.evaluate(() => {
          const m = __FCC.mad,
            o = m.orbit,
            q = o.q,
            b = q.crew[1];
          for (const gate of q.gates) {
            b.x = gate.x;
            b.z = gate.z;
            b.use = 0;
            o.use(b);
          }
        });
        await all((p) =>
          p.waitForFunction(
            (n) =>
              __FCC.state === 'over' &&
              __FCC.mad.s.planet.done === 4 &&
              __FCC.mad.won === (n === 236 || __FCC.net.id === 1),
            mode,
          ),
        );
        console.log('room', mode, clients.length);
        continue;
      }
      if (mode >= 213) {
        await guest.evaluate(() => __FCC.net.send({ t: 'bonus', op: 'planet', buttons: 2 }));
        await all((p) =>
          p.waitForFunction(
            (n) =>
              Object.keys(__FCC.mad.s.planet.crew).length === n &&
              __FCC.mad.s.planet.crew[1].tool === (__FCC.mad.s.planet.crew[0].tool + 1) % 16,
            clients.length,
          ),
        );
        await host.evaluate(() => __FCC.mad.orbit.spawn());
        await all((p) => p.waitForFunction(() => __FCC.mad.s.planet.serial > 0));
        if (mode === 214 || mode === 253 || mode === 215) {
          await host.evaluate(() => {
            const m = __FCC.mad,
              o = m.orbit,
              q = o.q;
            if (q.job < 0) {
              q.won = 2;
              q.round = 3;
            }
            q.done = q.goal - 1;
            o.score(q.crew[1]);
          });
          await all((p) =>
            p.waitForFunction(
              (r) =>
                __FCC.state === 'over' &&
                __FCC.mad.s.planet.cleared &&
                __FCC.mad.won === (r !== 215 || __FCC.net.id === 1),
              mode,
            ),
          );
          console.log('room', mode, clients.length);
          continue;
        }
        await host.evaluate(() => __FCC.mad.end('Crew'));
        await all((p) => p.waitForFunction(() => __FCC.state === 'over' && __FCC.mad.won));
        console.log('room', mode, clients.length);
        continue;
      }
      if (mode >= 205) {
        await guest.evaluate(() => __FCC.net.send({ t: 'bonus', op: 'planet', buttons: 2, fire: true }));
        await all((p) =>
          p.waitForFunction(
            (n) => Object.keys(__FCC.mad.s.planet.crew).length === n && __FCC.mad.s.planet.crew[1].tool === 1,
            clients.length,
          ),
        );
        await host.evaluate(() => {
          const g = __FCC,
            b = g.mad.s.planet.crew[0];
          g.mad.orbit.receive(0, { buttons: 2 });
          g.mad.orbit.summon(1, true);
        });
        await all((p) =>
          p.waitForFunction(() => __FCC.mad.s.planet.crew[0].tool === 1 && __FCC.mad.s.planet.serial > 1),
        );
        await host.evaluate(() => __FCC.mad.end('Team finish'));
        await all((p) => p.waitForFunction(() => __FCC.state === 'over' && __FCC.mad.won));
        console.log('room', mode, clients.length);
        continue;
      }
      if (mode >= 85) {
        // A rematch can leave the interpolated avatar crossing the button en
        // route to spawn. Allow two 20 Hz position samples after staging, then
        // check both the packet target and the avatar in the same XZ plane
        // as the game. Send exactly one action and require the gift everywhere.
        const stagedAt = await guest.evaluate(() => {
          __FCC.player.pos.set(0, 1, 0);
          __FCC.player.vel.set(0, 0, 0);
          return __FCC.mad.t;
        });
        await guest.waitForFunction((t) => __FCC.mad.t >= t + 0.1, stagedAt);
        await host.waitForFunction(() => {
          const { tp, pos } = __FCC.net.mates.get(1);
          return Math.hypot(tp.x, tp.z) < 1.5 && Math.hypot(pos.x, pos.z) < 1.5;
        });
        await guest.evaluate(() => __FCC.mad.apoc.send(8));
        await all((p) =>
          p.waitForFunction(() => __FCC.mad.apoc.s.why.press > 0 && __FCC.mad.s.players[1].gift >= 0),
        );
        if (mode >= 122 && mode <= 133) {
          await host.evaluate(() => {
            const g = __FCC;
            if (!g.boss) g.spawnBoss();
            g.boss.hp = 0.21 * g.boss.max;
          });
          await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.phase === 2 && __FCC.boss?.lgModel));
        }
      }
      if (mode === 189 || mode === 190) {
        await all((page) =>
          page.waitForFunction(
            () => __FCC.mad.apoc.s.why.chain >= 0 && __FCC.mad.apoc.s.why.fleet.length === 12,
          ),
        );
        await guest.evaluate(() => {
          __FCC.player.pos.set(-18, 0, 0);
          __FCC.player.vel.set(0, 0, 0);
        });
        await host.waitForFunction(() => {
          const a = __FCC.mad.apoc;
          return a.t > a.m.s.players[1].useAt && a.who(1).pos.x < -16;
        });
        await guest.evaluate(() => __FCC.mad.apoc.send(8));
        await all((page) =>
          page.waitForFunction(() => {
            const a = __FCC.mad.apoc;
            return a.s.why.theme === 6 && a.built === 4;
          }),
        );
      }
      if (mode >= 191) {
        await host.evaluate(() => {
          const g = __FCC;
          if (!g.boss) g.spawnBoss();
          g.boss.hp = g.boss.max * 0.21;
        });
        await all((page) => page.waitForFunction(() => __FCC.mad.apoc.s.phase === 2 && __FCC.boss?.lgModel));
      }
      if (mode === 155 || mode === 156) {
        for (const x of [62, -63]) {
          await guest.evaluate((x) => {
            const p = __FCC.player;
            p.pos.set(x, 0, 0);
            p.vel.set(0, 0, 0);
          }, x);
          await host.waitForFunction((x) => {
            const a = __FCC.mad.apoc;
            return Math.abs(a.who(1).pos.x - x) < 2 && a.t > (a.m.s.players[1].useAt || 0);
          }, x);
          await guest.evaluate(() => __FCC.mad.apoc.send(8));
          await all((page) =>
            page.waitForFunction((x) => {
              const a = __FCC.mad.apoc;
              return x > 0
                ? a.m.s.players[1].destination === 3
                : a.s.why.jobs === 1 && a.s.why.blocks[3] === 1;
            }, x),
          );
        }
      }
      if (mode === 157 || mode === 158) {
        await host.evaluate(() => {
          const g = __FCC,
            a = g.mad.apoc,
            q = a.s.why;
          if (g.z) {
            g.zRound(1);
            Object.assign(g.z, { left: 0, wait: 4 });
          }
          q.team = q.need;
          q.bossDown = true;
          q.transfer = 0.001;
          a.encoreTick(0.02);
        });
        await all((page) =>
          page.waitForFunction(() => {
            const a = __FCC.mad.apoc;
            return a.s.why.chapter === 1 && a.built === 12 && a.s.why.chief === 1;
          }),
        );
      }
      if (mode >= 81 && mode <= 84) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          if (__FCC.arena.terrain.plan.width !== 57) throw Error('Old city boundary');
          for (const [id, p] of __FCC.mad.list) {
            const c = a.s.why.fleet[id];
            p.pos.set(c.x, 0, c.z);
            if (!a.boardFleet(id)) throw Error('car ' + id);
          }
        });
        await all((page) =>
          page.waitForFunction((n) => {
            const a = __FCC.mad.apoc;
            return a.s.seats.length === n && a.s.why.fleet[__FCC.net.id].driver === __FCC.net.id;
          }, clients.length),
        );
        const last = clients.at(-1);
        await last.keyboard.down('w');
        await host.waitForFunction((i) => __FCC.mad.apoc.s.why.fleet[i].speed > 0.2, clients.length - 1);
        await last.keyboard.up('w');
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          for (const [id] of __FCC.mad.list) a.boardFleet(id);
        });
        await all((page) => page.waitForFunction(() => !__FCC.mad.apoc.s.seats.length));
        console.log('Fleet', mode, clients.length);
      }
      if (mode === 17 || mode === 64) {
        // Both towns use district 5. At x=7 the mower can deliver the
        // shopper to vendor 29 while the host is interpolating their pose.
        // Stand beyond its reach (|x| < 8), still in the same storefront.
        const stagedAt = await guest.evaluate(() => {
          __FCC.player.pos.set(9, 0, 9);
          __FCC.player.vel.set(0, 0, 0);
          return __FCC.mad.t;
        });
        await guest.waitForFunction((t) => __FCC.mad.t >= t + 0.1, stagedAt);
        await host.waitForFunction(() => {
          const { tp, pos } = __FCC.net.mates.get(1);
          return [tp, pos].every((v) => Math.hypot(v.x - 9, v.z - 9) < 0.75);
        });
        await guest.evaluate(() => __FCC.mad.apoc.send(8));
        await host.waitForFunction(() => __FCC.mad.s.players[1].actionAt > 0);
        const vendor = await host.evaluate(() => __FCC.mad.apoc.s.why.task);
        assert.equal(vendor, 28);
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.why.task === 28));
        console.log('Guest storefront', mode, vendor, clients.length);
      }
      if (mode === 65 || mode === 66) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          a.smash(0, 130);
          __FCC.player.pos.set(-5, 0, -9);
          a.wrongAction(0, 0);
        });
        await all((p) =>
          p.waitForFunction(() => {
            const a = __FCC.mad.apoc;
            return a.s.why.lost.includes(0) && a.s.why.car === 0 && a.s.seats.includes(0);
          }),
        );
      }
      if (mode === 79) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          a.s.why.choice = 2;
          a.wrongRound(3);
          a.wrongRound(4);
          const g = __FCC;
          g.z.wait = 100;
          g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -8));
          g.boss.hp = g.boss.max * 0.2;
        });
        await all((p) =>
          p.waitForFunction(
            () =>
              __FCC.mad.apoc.s.why.stop === 4 && __FCC.boss?.variant === 228 && __FCC.mad.apoc.s.phase === 2,
          ),
        );
      }
      if (mode === 73) await all((p) => p.waitForFunction(() => !!__FCC.mad.apoc.avatarBoss));
      if (mode === 62)
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.objects.some((x) => x.kind === 'fence')));
      if (mode === 53) {
        await host.evaluate(() => {
          __FCC.zRound(2);
          __FCC.z.wait = 55;
        });
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.place === 11));
      }
      if (mode === 52) {
        await host.evaluate(() => {
          const g = __FCC;
          g.z.wait = 100;
          g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -8));
          g.boss.hp = g.boss.max * 0.18;
          g.mad.apoc.s.attack = 0;
        });
        await all((p) =>
          p.waitForFunction(() => __FCC.boss?.variant === 216 && __FCC.mad.apoc.s.phase === 2),
        );
      }
      await guest.evaluate(() => __FCC.mad.apoc.send(8));
      await host.waitForFunction(() => __FCC.mad.s.players[1].actionAt > 0);
      if (mode >= 67 && mode <= 73) {
        const result = await host.evaluate((mode) => {
          const m = __FCC.mad,
            a = m.apoc,
            q = a.s.why,
            h = m.s.players[0],
            p = __FCC.player;
          m.s.t += 1;
          if (mode === 67) {
            q.carrier = -1;
            q.next = 0;
            p.pos.set(0, 0, 0);
          }
          if (mode === 72) {
            q.suspect = 0;
            p.pos.set(q.x, 0, q.z);
          }
          a.wrongAction(0, 0);
          if (mode === 68) {
            p.pos.set(-13, 0, -14);
            a.wrongTick(0.02);
          }
          if (mode === 70) {
            h.flight = m.t + 1;
            h.bowler = 0;
            p.pos.copy(a.bowls[0].position);
            a.wrongTick(0.02);
          }
          return [
            q.carrier === 0,
            h.points >= 3,
            p.vel.y > 0,
            q.pins > 0,
            q.braced[0] > m.t,
            q.n === 1,
            h.useAt > m.t + 2,
          ][mode - 67];
        }, mode);
        assert.ok(result, 'Versus action ' + mode);
      }
      if (mode === 65 || mode === 66) {
        await host.evaluate(() => {
          const g = __FCC,
            a = g.mad.apoc;
          a.s.seats = [];
          a.s.why.owned = [1, 2, 3];
          g.player.pos.set(0, 0, 18);
          a.wrongAction(0, 0);
        });
        await all((p) =>
          p.waitForFunction(
            () => __FCC.state === 'over' && __FCC.mad.won && __FCC.mad.winner.includes('tycoon'),
          ),
        );
      }
      if (mode === 49) await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.why.bid > 0));
      if ([85, 86, 88, 90, 91, 95, 108, 121].includes(mode)) {
        await host.evaluate((r) => {
          const m = __FCC.mad,
            a = m.apoc,
            q = a.s.why,
            u = m.s.players[1],
            p = a.who(1).pos;
          function use(x, z) {
            p.set(x, 0, z);
            a.chaosUse(1, 0);
          }
          if (r === 86) {
            for (const [x, z] of [
              [-6, -8],
              [6, -8],
              [-6, 7],
            ])
              use(x, z);
            u.hold = 24.99;
            a.chaosTick(0.03);
          } else for (let i = 0; i < 10 && !m.winner; i++) use(q.x, q.z);
          if (!m.winner) throw Error('No win in ' + r);
        }, mode);
        await guest.waitForFunction(() => __FCC.state === 'over' && __FCC.mad.won);
      }
      if (mode === 153) {
        await host.evaluate(() => __FCC.mad.apoc.death(0, 1));
        await guest.waitForFunction(() => __FCC.mad.apoc.s.why.crown === 1);
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          for (let i = 0; i < 4; i++) a.death(0, 1);
        });
        await guest.waitForFunction(() => __FCC.state === 'over' && __FCC.mad.won);
      }
      if (mode === 154) {
        await guest.evaluate(() => {
          const g = __FCC;
          g.player.hp = 0;
          g.downed = true;
          g.downT = 30;
        });
        await host.waitForFunction(() => __FCC.mad.s.players[1].recruited);
        await guest.waitForFunction(() => __FCC.mad.apoc.t > __FCC.mad.me.actionAt + 0.2);
        await guest.evaluate(() => __FCC.mad.apoc.send(8));
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.why.recruits > 0));
      }
      console.log('room', mode, clients.length);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
  }
})().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);

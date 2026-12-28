// Bundle with esbuild --platform=node --bundle for the same PeerJS imports as the game.
// Two game simulations linked by serialized packets, without the WebRTC transport.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Net } from '../src/net.js';
import { Madness } from '../src/madness.js';
import { Arcade } from '../src/arcade.js';
import { stage } from './breakaway.mjs';
const noop = () => {},
  wire = (packet) => JSON.parse(JSON.stringify(packet));
// A guest connection persists when the host changes arenas or restarts the clock.
const peer = {
  id: 1,
  tp: new Vector3(),
  pos: new Vector3(),
  last: performance.now(),
  conn: {},
  update() {
    this.pos.copy(this.tp);
  },
};
for (const mode of ['coop', 'versus', 'zombies']) {
  for (let i = 0; i < 12; i++) {
    const host = stage(i),
      guest = stage(i, host);
    for (const m of [host, guest]) {
      const g = m.g;
      Object.assign(m, {
        request: Madness.prototype.request,
        receive: Madness.prototype.receive,
        sync: Madness.prototype.sync,
        id: m.host ? 0 : 1,
      });
      Object.assign(g, {
        mad: m,
        mode,
        stats: {},
        score: [0, 0],
        state: 'play',
        mod: null,
        clock: 30,
        shake: noop,
        track: noop,
        z: mode === 'zombies' ? { round: 1, left: 9, wait: 2 } : null,
      });
      Object.assign(g.player, { max: 100, pitch: 0, yaw: 0 });
      g.net = Object.assign(Object.create(Net.prototype), {
        g,
        id: m.id,
        host: m.host,
        on: true,
        acc: 0,
        mates: new Map(m.host ? [[1, peer]] : []),
        send(packet) {
          host.g.net.fromClient(wire(packet), peer);
        },
        to(_, packet) {
          guest.g.net.fromHost(wire(packet));
        },
      });
    }
    const step = () => {
      guest.g.net.tick(0.06);
      host.g.net.tick(0.06);
      guest.wild.tick(0.02);
    };
    const b = host.wild.blocks
      .filter((b) => b.kind === 'span')
      .sort((a, b) => b.root.position.length() - a.root.position.length())[0];
    guest.g.player.pos.set(b.x, b.y + 0.18, b.z);
    step();
    assert(peer.pos.distanceTo(guest.g.player.pos) < 0.02, 'position clipped on map ' + i);
    assert.equal(guest.wild.blocks[b.id].root.visible, true);
    Arcade.slamLand.call(guest.g);
    step();
    assert(!host.wild.alive(b));
    assert(!guest.wild.blocks[b.id].root.visible);
    host.list.push([1, peer]);
    guest.g.player.pos.copy(host.wild.traps[0].plate.position);
    step();
    host.t = guest.t = 12;
    host.wild.tick(0.02);
    step();
    assert.equal(guest.s.fuses[0], 12);
    assert(guest.wild.traps[0].beam.visible);
    host.wild.dispose();
    guest.wild.dispose();
  }
  console.log(mode, '12/12');
}

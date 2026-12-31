import { strict as assert } from 'node:assert';
import { EventEmitter } from 'node:events';
import { PostLink, postLabel } from '../src/postLink.js';

const pending = [];
function flush() {
  let n = 0;
  while (pending.length) {
    assert(++n < 100);
    pending.shift()();
  }
}
let deliveries = 0,
  devices = 0,
  maxBytes = 0;
function host(code, mode) {
  const n = {
    on: true,
    host: true,
    playing: false,
    code,
    peer: {},
    g: { tourConfig: { league: { mode } } },
    bench: { local: false },
    mates: new Map([
      [1, { id: 1, bot: 0 }],
      [2, { id: 2 }],
    ]),
    cast(m) {
      assert.equal(m.t, 'mail');
    },
    start() {
      if (this.post.permit()) {
        assert(!this.playing);
        this.playing = true;
        devices++;
      }
    },
  };
  n.post = new PostLink(n, 'room-');
  return n;
}
function setup() {
  const a = host('ACDEF', 254),
    b = host('XYZZY', 255);
  b.peer.connect = (name, opts) => {
    assert.equal(name, 'room-' + a.code);
    assert.equal(opts.label, postLabel);
    const one = new EventEmitter(),
      two = new EventEmitter();
    for (const [mine, theirs, you] of [
      [one, two, a],
      [two, one, b],
    ]) {
      mine.peer = 'room-' + you.code;
      mine.open = true;
      mine.send = (m) => {
        assert(mine.open);
        const bytes = JSON.stringify(m);
        maxBytes = Math.max(maxBytes, bytes.length);
        assert(!/name|room|member|city|crew|identity|rig|profile|code|owner|cardKey|user/.test(bytes));
        deliveries++;
        pending.push(() => {
          if (theirs.open) theirs.emit('data', structuredClone(m));
        });
      };
      mine.close = () => {
        if (!mine.open) return;
        mine.open = false;
        pending.push(() => {
          theirs.open = false;
          theirs.emit('close');
        });
      };
    }
    a.post.accept(two);
    pending.push(() => {
      if (one.open) one.emit('open');
    });
    return one;
  };
  const open = () => {
    a.post.open();
    b.post.call('ACDEF');
    flush();
    assert.equal(a.post.phase, 'offered');
    assert.equal(b.post.phase, 'calling');
  };
  const play = (turn = 0) => {
    open();
    a.start();
    b.start();
    assert(!a.playing && !b.playing);
    a.post.agree();
    flush();
    assert.deepEqual(b.post.ticket(), { people: 2, bots: 1, mode: 254 });
    assert.deepEqual(a.post.ticket(), { people: 2, bots: 1, mode: 255 });
    const [x, y] = turn % 2 ? [a, b] : [b, a];
    x.start();
    x.start();
    flush();
    assert(!a.playing && !b.playing);
    y.start();
    flush();
    assert(a.playing && b.playing);
    assert(!a.post.point());
    for (const n of [a, b]) n.post.tick(n.post.contest);
    flush();
  };
  return {
    a,
    b,
    play,
    open,
    stop() {
      a.post.close();
      b.post.close();
      flush();
    },
  };
}
{
  const { a, b, open, stop } = setup();
  try {
    b.post.call('x');
    assert.equal(b.post.message, 'code');
    b.post.call('xyZZy');
    assert.equal(b.post.phase, 'closed');
    open();
    a.post.close();
    flush();
    assert.equal(b.post.phase, 'closed');
    open();
    a.post.agree();
    flush();
    b.g.tourConfig.league.mode = 285;
    b.post.change();
    flush();
    assert.equal(a.post.phase, 'closed');
    assert(!a.playing && !b.playing);
    a.post.open();
    a.post.receive({ op: 'request', mode: 254, people: 9, bots: 0 });
    assert.equal(a.post.phase, 'closed');
  } finally {
    stop();
  }
}
for (let n = 0; n < 128; n++) {
  const { a, b, play, stop } = setup();
  try {
    play(n);
    const l = a.post.contest,
      r = b.post.contest;
    a.post.receive({ op: 'stamp', n: 3 });
    b.post.receive({ op: 'tally', away: 1, home: 1, done: true });
    assert(!r.result && !l.result && l.theirs === 0 && r.ours === 0);
    for (let i = 0; i < 8 && !l.result; i++) {
      if (n % 16 === 0 && i === 1) {
        a.post.close();
        flush();
        assert.equal(l.result, 'left');
        assert.equal(r.result, 'left');
        assert(a.playing && b.playing);
        break;
      }
      if (n % 5 === 0 && i === 2) {
        (n % 2 ? b : a).post.done(n % 2 ? r : l);
      } else if (n % 8 === 3) {
        assert(b.post.point());
        assert(!b.post.point());
        assert(a.post.point());
      } else {
        assert((n & (1 << i) ? a : b).post.point());
      }
      flush();
      assert.equal(l.ours, r.theirs);
      assert.equal(l.theirs, r.ours);
      assert(Math.max(l.ours, r.ours) <= 3);
    }
    assert(l.result && r.result);
    assert.equal(r.result, { won: 'lost', lost: 'won', draw: 'draw', left: 'left' }[l.result]);
    assert(!a.post.point() && !b.post.point());
  } finally {
    stop();
  }
}
assert(maxBytes < 96);
console.log('Paired rooms', devices, 'starts', deliveries, 'ordered messages, largest', maxBytes, 'bytes');

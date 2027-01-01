import { isBooked } from './booked/program.js';

// Presence survives the results screen, where the simulation no longer
// ticks. Browsers can disappear without WebRTC delivering a close event.
export const isDisasterRoom = (net) =>
  net.on && (net.g.tourConfig?.league?.mode >= 254 || net.g.mad?.apoc?.mode >= 254);
const leave = { t: 'depart' };
const awake = { t: 'present' };
const timeout = 12000;
const down = (state) => state === 'disconnected' || state === 'failed' || state === 'closed';
export class Presence {
  constructor(net) {
    this.net = net;
    this.hide = () => {
      if (!isDisasterRoom(net)) return;
      net.g.mad?.orbit?.save();
      net.close();
    };
  }
  start() {
    this.stop();
    this.peer = this.net.peer;
    this.active = false;
    this.last = this.tickAt = performance.now();
    this.timer = setInterval(() => this.tick(performance.now()), 1000);
    window.addEventListener('pagehide', this.hide);
  }
  heard() {
    this.last = performance.now();
  }
  launch(mode, now = performance.now()) {
    this.kickoff(mode >= 254, now, isBooked(mode));
  }
  kickoff(disaster, now = performance.now(), booked = false) {
    // Waiting for a friend or choosing a rig in a lobby isn't a missed packet.
    // An initial shader compile can block one end before its first image.
    // End that allowance when that specific peer confirms its renderer.
    this.frameAt = this.last = this.tickAt = now;
    this.disconnectedAt = null;
    this.motionAt = now;
    this.slowFrame = false;
    this.courtGrace = 0;
    this.firstFrame = !!disaster;
    // In Double Booked the GPU may still be compiling the other floor
    // after render() returns. Watch a few real draws, with a fixed limit.
    this.warmup = booked ? 4 : 1;
    this.pendingUntil = disaster ? now + (booked ? 60000 : 35000) : 0;
    if (this.net.host)
      for (const x of this.net.mates.values()) {
        if (Number.isInteger(x.bot)) continue;
        x.last = now;
        x.disconnectedAt = null;
        x.pendingUntil = this.pendingUntil;
        x.drainedFor = null;
        x.openingUntil = 0;
      }
  }
  // Classic courts and their next quarters can compile different arenas.
  // Some browsers block both timers and movement while shaders compile.
  // Start once per court and stop as soon as the guest has sent a second
  // of positions. A stalled player cannot refresh this allowance.
  openCourt(now = performance.now()) {
    const net = this.net;
    if (!net.on || !net.host || !net.playing || isDisasterRoom(net)) return;
    for (const x of net.mates.values()) {
      if (Number.isInteger(x.bot) || !x.conn?.open) continue;
      x.openingUntil = now + 60000;
      x.samples = 0;
    }
  }
  position(peer) {
    if (peer.openingUntil && ++peer.samples >= 20) peer.openingUntil = 0;
  }
  // A stalled graphics thread cannot process queued guest input. On resume
  // allow one short drain per last packet. Repeated long frames without a
  // new packet must never extend a disconnected guest's seat indefinitely.
  frame(now) {
    const paused = now - this.frameAt > 4000;
    // A pair of extremely long frames can leave both renderers waiting
    // while WebRTC is still connected. Cap the allowance from the last
    // received packet, never from a fresh frame on a silent connection.
    if (paused && this.slowFrame) this.courtGrace = now + 12000;
    this.slowFrame = paused;
    this.frameAt = now;
    if (!paused || !this.net.host) return;
    for (const peer of this.net.mates.values()) {
      if (Number.isInteger(peer.bot) || peer.drainedFor === peer.last) continue;
      peer.drainedFor = peer.last;
      peer.pendingUntil = Math.max(peer.pendingUntil || 0, now + 1800);
    }
  }
  painted() {
    if (!this.firstFrame || !this.net.on || --this.warmup > 0) return;
    this.firstFrame = false;
    const message = { t: 'present', painted: true };
    if (this.net.host) this.net.cast(message);
    else this.net.send(message);
  }
  stale(x, now, limit = timeout) {
    const g = this.net.g,
      q = g.mad?.orbit?.q,
      conn = x === this ? this.net.up : x.conn;
    if (q?.booked) {
      // PeerJS can still say "open" after a browser disappears. A slow
      // first draw or replay needs its full grace period on a healthy link.
      // Give a dropped link four seconds to recover AND require a full
      // heartbeat timeout before returning a seat to the bench.
      const pc = conn?.peerConnection;
      if (down(pc?.connectionState) || down(pc?.iceConnectionState)) {
        x.disconnectedAt ??= now;
        if (now - x.disconnectedAt >= 4000 && now - x.last >= timeout) return true;
      } else x.disconnectedAt = null;
    }
    // A confirmed horn can switch to a group photo or a 3D replay while
    // another peer is still on the court. Keep that seat for one bounded
    // render stall. Departures and closed channels still take effect at once.
    if (q?.booked && q.finished && (g.state === 'play' || g.state === 'over') && conn?.open)
      limit = Math.max(limit, 36000);
    return !(now < x.pendingUntil) && now - x.last >= limit;
  }
  seatExpired(peer, now) {
    if (peer.conn?.open && now < peer.openingUntil) return false;
    const slow = now < this.courtGrace && peer.conn?.open && !isDisasterRoom(this.net);
    return this.stale(peer, now, slow ? 36000 : 20000);
  }
  tick(now) {
    const net = this.net;
    if (this.peer !== net.peer) return;
    const resumed = !this.active || now - this.tickAt > 4000;
    this.tickAt = now;
    if (!isDisasterRoom(net)) {
      // Normal court traffic depends on animation frames. While shaders
      // compile or the renderer stalls, keep the guest's existing channel
      // alive without sending a move, advancing the game or creating a peer.
      if (
        net.on &&
        net.playing &&
        !net.host &&
        net.up?.open &&
        now - this.motionAt >= 900 &&
        (net.up.dataChannel?.bufferedAmount || 0) < 60000
      )
        net.send(awake);
      this.last = now;
      this.active = false;
      return;
    }
    this.active = true;
    if (net.host) {
      // A hidden tab can be suspended. Give its peers a chance to answer on wake.
      for (const x of net.mates.values()) {
        if (Number.isInteger(x.bot)) continue;
        if (resumed) x.last = now;
        if (this.stale(x, now)) {
          net.links.delete(x.conn);
          net.drop(x);
          try {
            x.conn?.close();
          } catch {
            /* already closed */
          }
        } else if ((x.conn?.dataChannel?.bufferedAmount || 0) < 60000) net.to(x, awake);
      }
    } else {
      if (resumed) this.last = now;
      if (this.stale(this, now)) return net.lost(this.peer);
      net.send(awake);
    }
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    window.removeEventListener('pagehide', this.hide);
    this.peer = null;
    this.firstFrame = false;
    this.pendingUntil = 0;
  }
  bye() {
    this.stop();
    if (!isDisasterRoom(this.net)) return;
    if (this.net.host) this.net.cast(leave);
    else this.net.send(leave);
  }
}

export function keepResults(g) {
  const game = g.mad?.orbit,
    page = document.getElementById('edition20');
  if (!game?.tv || g.state !== 'over' || !page || !document.getElementById('over')?.classList.contains('on'))
    return false;
  game.hostLeft = true;
  const line = document.createElement('p');
  line.setAttribute('role', 'status');
  line.textContent = 'The host left. You can still watch the replay or set up another game.';
  page.append(line);
  document.getElementById('bAgain').textContent = 'Set up another game';
  return true;
}

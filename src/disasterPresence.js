// Presence survives the results screen, where the simulation no longer
// ticks. Browsers can disappear without WebRTC delivering a close event.
export const isDisasterRoom = (net) =>
  net.on && (net.g.tourConfig?.league?.mode >= 254 || net.g.mad?.apoc?.mode >= 254);
const leave = { t: 'depart' };
const awake = { t: 'present' };
const timeout = 12000;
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
  tick(now) {
    const net = this.net;
    if (this.peer !== net.peer) return;
    const resumed = !this.active || now - this.tickAt > 4000;
    this.tickAt = now;
    if (!isDisasterRoom(net)) {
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
        if (now - x.last >= timeout) {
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
      if (now - this.last >= timeout) return net.lost(this.peer);
      net.send(awake);
    }
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    window.removeEventListener('pagehide', this.hide);
    this.peer = null;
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

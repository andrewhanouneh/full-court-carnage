// Only the two complementary floors can share a final. No avatar, inputs,
// position, room code, save or display name ever travels between simulations.
export const gymMode = (mode) => mode === 317 || mode === 318;
export const compatibleFloors = (a, b) => (gymMode(a) || gymMode(b) ? gymMode(a) && gymMode(b) && a !== b : true);

const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const ticket = (id) => inRange(id, 1, 8); // one per side per quarter
const panel = (id, n) => ticket(id) && inRange(n, 1, 4) && (id - 1) % 2 === (n > 2 ? 1 : 0);
const clock = (ms) => inRange(ms, 0, 140000);
const points = (n) => inRange(n, 0, 2048);
const seats = (n) => inRange(n, 0, 7);

// Exact arity and integer values only. Scores and time come from upstairs,
// volunteer requests and rescue progress from downstairs. The rule engine
// must still check the live panel and clock before honoring a decision.
function valid(upstairs, kind, data) {
  if (!Array.isArray(data) || data.length > 5) return false;
  const [a, b, c, d, e] = data;
  if (upstairs) {
    switch (kind) {
      case 'clock':
        return data.length === 5 && clock(a) && points(b) && points(c) && inRange(d, -1, 1) && seats(e);
      case 'bell':
        return data.length === 1 && clock(a);
      case 'raise':
        return data.length === 3 && panel(a, b) && clock(c);
      case 'deny':
        return data.length === 1 && ticket(a);
      case 'slam':
        return data.length === 3 && panel(a, b) && clock(c);
      case 'result':
        return data.length === 5 && ticket(a) && inRange(b, 0, 2) && points(c) && points(d) && seats(e);
    }
  } else {
    switch (kind) {
      case 'offer':
        return data.length === 2 && panel(a, b);
      case 'choice':
        return data.length === 2 && ticket(a) && inRange(b, 1, 2);
      case 'bus':
        return data.length === 1 && seats(a);
    }
  }
  return false;
}

export class GymWire {
  constructor(mode) {
    this.upstairs = mode === 317;
    this.sent = this.seen = 0;
    this.inbox = [];
  }
  send(link, kind, ...data) {
    if (!valid(this.upstairs, kind, data)) return false;
    return link.send('gym', { n: ++this.sent, kind, data });
  }
  // The PostLink is ordered and reliable. Ignore redelivery, unexpected
  // operations and excess traffic while a tab is suspended.
  read(m) {
    if (
      m?.op !== 'gym' ||
      !inRange(m.n, this.seen + 1, 100000) ||
      !valid(!this.upstairs, m.kind, m.data) ||
      this.overflow
    )
      return false;
    if (this.inbox.length >= 96) {
      this.overflow = true;
      return false;
    }
    this.seen = m.n;
    this.inbox.push({ kind: m.kind, data: m.data.slice() });
    return true;
  }
}

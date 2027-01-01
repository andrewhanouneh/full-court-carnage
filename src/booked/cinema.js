const WINDOW_SECONDS = 6;
const MAX_DURATION_MS = 6000;
const MAX_KNOTS = 18;
const COORD_SCALE = 1000;
const HEIGHT_SCALE = 100;
const MAX_HEIGHT_CM = 1500;
const SIMPLIFY_EPSILON = 1e-5;
const PLAY_KINDS = ['run', 'pass', 'bank', 'shoot', 'dunk', 'catch'];
const KIND_INDEX = { run: 0, pass: 1, bank: 2, shoot: 3, dunk: 4, catch: 5 };

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPositiveFinite = (value) => isFiniteNumber(value) && value > 0;
const zeroSafe = (value) => (value === 0 ? 0 : value);
const clampInt = (value, min, max) => zeroSafe(Math.min(max, Math.max(min, Math.round(value))));
const clonePoint = (p) => ({
  t: zeroSafe(p.t),
  x: zeroSafe(p.x),
  z: zeroSafe(p.z),
  y: zeroSafe(p.y),
  kind: p.kind,
  seat: p.seat,
});

function isValidSample(sample) {
  return (
    sample !== null &&
    typeof sample === 'object' &&
    isFiniteNumber(sample.t) &&
    isFiniteNumber(sample.x) &&
    isFiniteNumber(sample.z) &&
    isFiniteNumber(sample.y) &&
    typeof sample.kind === 'string' &&
    Object.hasOwn(KIND_INDEX, sample.kind) &&
    Number.isInteger(sample.seat) &&
    sample.seat >= -1 &&
    sample.seat <= 7
  );
}

function hasValidSamples(samples, strictOrder) {
  for (let i = 0; i < samples.length; i += 1) {
    if (!isValidSample(samples[i])) return false;
    if (
      i > 0 &&
      strictOrder !== null &&
      (strictOrder ? samples[i].t <= samples[i - 1].t : samples[i].t < samples[i - 1].t)
    ) {
      return false;
    }
  }
  return true;
}

function lerpBoundary(a, b, t) {
  const ratio = (t - a.t) / (b.t - a.t);
  const kind = t - a.t <= 1e-9 ? a.kind : 'run';
  return {
    t,
    x: a.x + (b.x - a.x) * ratio,
    z: a.z + (b.z - a.z) * ratio,
    y: a.y + (b.y - a.y) * ratio,
    kind,
    seat: a.seat,
  };
}

function sliceWindow(samples, windowStart, finish) {
  const windowed = [];
  let beforeStart = null;
  let afterStart = null;
  let beforeFinish = null;
  let afterFinish = null;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i];
    if (sample.t < windowStart) {
      beforeStart = sample;
    } else if (sample.t > finish) {
      if (afterStart === null) afterStart = sample;
      if (afterFinish === null) afterFinish = sample;
    } else {
      if (afterStart === null) afterStart = sample;
      beforeFinish = sample;
      windowed.push(sample);
    }
  }
  if (beforeStart !== null && afterStart !== null && (windowed.length === 0 || windowed[0].t > windowStart)) {
    windowed.unshift(lerpBoundary(beforeStart, afterStart, windowStart));
  }
  const lastBeforeFinish = beforeFinish ?? beforeStart;
  if (
    lastBeforeFinish !== null &&
    afterFinish !== null &&
    (windowed.length === 0 || windowed[windowed.length - 1].t < finish)
  ) {
    windowed.push(lerpBoundary(lastBeforeFinish, afterFinish, finish));
  }
  return windowed;
}

function quantizeSamples(windowed, halfWidth, halfLength) {
  const origin = windowed[0].t;
  const knots = [];
  for (let i = 0; i < windowed.length; i += 1) {
    const s = windowed[i];
    const ms = clampInt((s.t - origin) * 1000, 0, MAX_DURATION_MS);
    const tuple = [
      ms,
      clampInt((s.x / halfWidth) * COORD_SCALE, -COORD_SCALE, COORD_SCALE),
      clampInt((s.z / halfLength) * COORD_SCALE, -COORD_SCALE, COORD_SCALE),
      clampInt(s.y * HEIGHT_SCALE, 0, MAX_HEIGHT_CM),
      KIND_INDEX[s.kind],
      s.seat,
    ];
    const prev = knots[knots.length - 1];
    if (prev && prev[0] === ms) {
      if (prev[4] === 0 || tuple[4] !== 0) knots[knots.length - 1] = tuple;
    } else {
      knots.push(tuple);
    }
  }
  return knots;
}

function knotError(a, b, point, scaleX, scaleZ) {
  const ax = a[1] * scaleX,
    az = a[2] * scaleZ,
    ay = a[3] / COORD_SCALE;
  const bx = b[1] * scaleX,
    bz = b[2] * scaleZ,
    by = b[3] / COORD_SCALE;
  const px = point[1] * scaleX,
    pz = point[2] * scaleZ,
    py = point[3] / COORD_SCALE;
  const dx = bx - ax,
    dz = bz - az,
    dy = by - ay;
  const alpha = (point[0] - a[0]) / (b[0] - a[0]);
  const timeError = Math.hypot(px - (ax + dx * alpha), pz - (az + dz * alpha), py - (ay + dy * alpha));
  const lenSq = dx * dx + dz * dz + dy * dy;
  const proj = lenSq > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz + (py - ay) * dy) / lenSq)) : 0;
  const geoError = Math.hypot(px - (ax + dx * proj), pz - (az + dz * proj), py - (ay + dy * proj));
  return geoError + timeError;
}

function selectKnots(knots, halfWidth, halfLength) {
  if (knots.length <= MAX_KNOTS) return knots;
  const maxHalf = Math.max(halfWidth, halfLength);
  const scaleX = halfWidth / (COORD_SCALE * maxHalf);
  const scaleZ = halfLength / (COORD_SCALE * maxHalf);
  const events = [];
  for (let i = 1; i < knots.length - 1; i += 1) {
    if (knots[i][4] !== 0) events.push(i);
  }
  const eventOnly = events.length > MAX_KNOTS - 2;
  const selected = eventOnly ? [0, knots.length - 1] : [0, ...events, knots.length - 1];
  const eventSet = eventOnly ? new Set(events) : null;
  while (selected.length < MAX_KNOTS) {
    let bestIndex = -1,
      bestScore = -1,
      bestSpread = -1;
    for (let seg = 0; seg < selected.length - 1; seg += 1) {
      const start = selected[seg],
        end = selected[seg + 1];
      const a = knots[start],
        b = knots[end];
      for (let i = start + 1; i < end; i += 1) {
        if (eventSet !== null && !eventSet.has(i)) continue;
        const score = knotError(a, b, knots[i], scaleX, scaleZ);
        const spread = Math.min(knots[i][0] - a[0], b[0] - knots[i][0]);
        if (score > bestScore || (score === bestScore && spread > bestSpread)) {
          bestIndex = i;
          bestScore = score;
          bestSpread = spread;
        }
      }
    }
    if (bestIndex === -1 || (!eventOnly && bestScore <= SIMPLIFY_EPSILON)) break;
    selected.push(bestIndex);
    selected.sort((a, b) => a - b);
  }
  return selected.map((index) => knots[index]);
}

export function packPlay(samples, finish, halfWidth, halfLength) {
  if (
    !Array.isArray(samples) ||
    samples.length < 2 ||
    !isFiniteNumber(finish) ||
    !isPositiveFinite(halfWidth) ||
    !isPositiveFinite(halfLength)
  ) {
    return null;
  }
  if (!hasValidSamples(samples, false)) return null;
  const windowed = sliceWindow(samples, finish - WINDOW_SECONDS, finish);
  if (windowed.length < 2) return null;
  const knots = quantizeSamples(windowed, halfWidth, halfLength);
  return knots.length < 2 ? null : selectKnots(knots, halfWidth, halfLength);
}

export function unpackPlay(tape, halfWidth, halfLength) {
  if (
    !Array.isArray(tape) ||
    tape.length < 2 ||
    tape.length > MAX_KNOTS ||
    !isPositiveFinite(halfWidth) ||
    !isPositiveFinite(halfLength)
  ) {
    return null;
  }
  const points = [];
  let prevMs = -1;
  for (let i = 0; i < tape.length; i += 1) {
    const entry = tape[i];
    if (!Array.isArray(entry) || entry.length !== 6) return null;
    const [ms, u, v, h, kindIndex, seat] = entry;
    if (
      !Number.isInteger(ms) ||
      !Number.isInteger(u) ||
      !Number.isInteger(v) ||
      !Number.isInteger(h) ||
      !Number.isInteger(kindIndex) ||
      !Number.isInteger(seat)
    ) {
      return null;
    }
    if (ms < 0 || ms > MAX_DURATION_MS || (i === 0 ? ms !== 0 : ms <= prevMs)) return null;
    if (u < -COORD_SCALE || u > COORD_SCALE || v < -COORD_SCALE || v > COORD_SCALE || h < 0 || h > MAX_HEIGHT_CM)
      return null;
    if (kindIndex < 0 || kindIndex >= PLAY_KINDS.length || seat < -1 || seat > 7) return null;
    points.push({
      t: ms / 1000,
      x: zeroSafe((u / COORD_SCALE) * halfWidth),
      z: zeroSafe((v / COORD_SCALE) * halfLength),
      y: h / HEIGHT_SCALE,
      kind: PLAY_KINDS[kindIndex],
      seat,
    });
    prevMs = ms;
  }
  return points;
}

export function readPlay(points, elapsed) {
  if (!Array.isArray(points) || points.length === 0 || !isFiniteNumber(elapsed) || !hasValidSamples(points, true)) {
    return null;
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (elapsed <= first.t) return clonePoint(first);
  if (elapsed >= last.t) return clonePoint(last);
  let low = 0,
    high = points.length - 1;
  while (low + 1 < high) {
    const mid = (low + high) >> 1;
    if (points[mid].t <= elapsed) low = mid;
    else high = mid;
  }
  const a = points[low],
    b = points[low + 1];
  const ratio = (elapsed - a.t) / (b.t - a.t);
  return {
    t: zeroSafe(elapsed),
    x: zeroSafe(a.x + (b.x - a.x) * ratio),
    z: zeroSafe(a.z + (b.z - a.z) * ratio),
    y: zeroSafe(a.y + (b.y - a.y) * ratio),
    kind: a.kind,
    seat: a.seat,
  };
}

export function editArrow(points, index, x, z) {
  if (
    !Array.isArray(points) ||
    !Number.isInteger(index) ||
    index <= 0 ||
    index >= points.length ||
    !isFiniteNumber(x) ||
    !isFiniteNumber(z)
  ) {
    return null;
  }
  if (!hasValidSamples(points, null)) return null;
  return points.map((point, i) =>
    i === index ? { ...clonePoint(point), x: zeroSafe(x), z: zeroSafe(z) } : clonePoint(point),
  );
}

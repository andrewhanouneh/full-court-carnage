const MAX_CELLS = 30000;
const LOS_STEP = 0.28;
const EPS = 1e-12;

export class CourtRoutes {
  #minX;
  #maxX;
  #minZ;
  #maxZ;
  #canStand;
  #cols;
  #rows;
  #stepX;
  #stepZ;
  #stepDiag;
  #minStep;
  #walk; // Uint8Array: 0=unknown, 1=blocked, 2=open
  #comp; // Int32Array: 0=unknown, >0=connected component id
  #compSeq = 0;
  #gScore; // Float64Array
  #parent; // Int32Array
  #seen; // Uint32Array
  #closed; // Uint32Array
  #stamp = 0;
  #heapIdx; // Int32Array
  #heapF; // Float64Array
  #heapPos; // Int32Array
  #heapSize = 0;
  #pathBuf; // Int32Array

  constructor(minX, maxX, minZ, maxZ, canStand, spacing = 1.1) {
    if (
      !Number.isFinite(minX) ||
      !Number.isFinite(maxX) ||
      !Number.isFinite(minZ) ||
      !Number.isFinite(maxZ)
    ) {
      throw new RangeError('Map bounds must be finite numbers');
    }
    if (typeof canStand !== 'function') {
      throw new TypeError('canStand must be a function');
    }

    this.#minX = Math.min(minX, maxX);
    this.#maxX = Math.max(minX, maxX);
    this.#minZ = Math.min(minZ, maxZ);
    this.#maxZ = Math.max(minZ, maxZ);
    this.#canStand = canStand;

    const spanX = Math.max(this.#maxX - this.#minX, 1e-6);
    const spanZ = Math.max(this.#maxZ - this.#minZ, 1e-6);
    let step = Number.isFinite(spacing) && spacing > 0 ? Math.max(spacing, 0.1) : 1.1;
    let cols = Math.max(1, Math.ceil(spanX / step));
    let rows = Math.max(1, Math.ceil(spanZ / step));

    while (cols * rows > MAX_CELLS) {
      const ratio = (cols * rows) / MAX_CELLS;
      step *= cols === 1 || rows === 1 ? ratio * 1.002 : Math.sqrt(ratio) * 1.005;
      cols = Math.max(1, Math.ceil(spanX / step));
      rows = Math.max(1, Math.ceil(spanZ / step));
    }

    const size = cols * rows;
    this.#cols = cols;
    this.#rows = rows;
    this.#stepX = spanX / cols;
    this.#stepZ = spanZ / rows;
    this.#stepDiag = Math.hypot(this.#stepX, this.#stepZ);
    this.#minStep = Math.min(this.#stepX, this.#stepZ);

    this.#walk = new Uint8Array(size);
    this.#comp = new Int32Array(size);
    this.#gScore = new Float64Array(size);
    this.#parent = new Int32Array(size);
    this.#seen = new Uint32Array(size);
    this.#closed = new Uint32Array(size);
    this.#heapIdx = new Int32Array(size);
    this.#heapF = new Float64Array(size);
    this.#heapPos = new Int32Array(size);
    this.#pathBuf = new Int32Array(size);
  }

  #recent = new Map();
  invalidate() {
    this.#recent.clear();
    this.#walk.fill(0);
    this.#comp.fill(0);
    this.#compSeq = 0;
  }

  steer(pos, goal) {
    const px = pos?.x;
    const pz = pos?.z;
    const gx = goal?.x;
    const gz = goal?.z;
    if (!Number.isFinite(px) || !Number.isFinite(pz) || !Number.isFinite(gx) || !Number.isFinite(gz)) {
      return {
        x: Number.isFinite(px) ? px : this.#minX,
        z: Number.isFinite(pz) ? pz : this.#minZ,
      };
    }

    // Shared by a whole team. Parked players often request identical routes.
    const key = [px, pz, gx, gz].join(',');
    let next = this.#recent.get(key);
    if (!next) {
      next = this.#solve(px, pz, gx, gz);
      if (this.#recent.size >= 96) this.#recent.delete(this.#recent.keys().next().value);
      this.#recent.set(key, next);
    }
    return { ...next };
  }

  #solve(px, pz, gx, gz) {
    const posIn = px >= this.#minX && px <= this.#maxX && pz >= this.#minZ && pz <= this.#maxZ;
    const goalIn = gx >= this.#minX && gx <= this.#maxX && gz >= this.#minZ && gz <= this.#maxZ;
    const posOpen = posIn && Boolean(this.#canStand(px, pz));
    const goalOpen = goalIn && Boolean(this.#canStand(gx, gz));

    if (posOpen && goalOpen && this.#lineClear(px, pz, gx, gz)) {
      return { x: gx, z: gz };
    }

    const cpx = px < this.#minX ? this.#minX : px > this.#maxX ? this.#maxX : px;
    const cpz = pz < this.#minZ ? this.#minZ : pz > this.#maxZ ? this.#maxZ : pz;
    const cgx = gx < this.#minX ? this.#minX : gx > this.#maxX ? this.#maxX : gx;
    const cgz = gz < this.#minZ ? this.#minZ : gz > this.#maxZ ? this.#maxZ : gz;

    const startIdx = this.#findNearest(cpx, cpz, 0);
    if (startIdx === -1) {
      return { x: cpx, z: cpz };
    }

    let goalIdx = this.#findNearest(cgx, cgz, 0);
    if (goalIdx === -1) {
      return this.#cellPoint(startIdx);
    }

    let targetExact = goalOpen;
    const startComp = this.#comp[startIdx];
    if (startComp !== 0 && this.#comp[goalIdx] !== startComp) {
      goalIdx = this.#findNearest(cgx, cgz, startComp);
      targetExact = false;
    }

    if (!targetExact && posOpen) {
      const gcx = goalIdx % this.#cols;
      const gcz = (goalIdx - gcx) / this.#cols;
      const gwx = this.#cellX(gcx);
      const gwz = this.#cellZ(gcz);
      if (this.#lineClear(px, pz, gwx, gwz)) {
        return { x: gwx, z: gwz };
      }
    }

    if (startIdx === goalIdx) {
      if (targetExact && posOpen) {
        const pt = this.#cellPoint(startIdx);
        if ((pt.x - px) ** 2 + (pt.z - pz) ** 2 > 1e-4) return pt;
        return { x: gx, z: gz };
      }
      return this.#cellPoint(startIdx);
    }

    const { len, reached } = this.#astar(startIdx, goalIdx, cgx, cgz);
    const endIdx = this.#pathBuf[len - 1];
    const endCx = endIdx % this.#cols;
    const endCz = (endIdx - endCx) / this.#cols;
    const endX = this.#cellX(endCx);
    const endZ = this.#cellZ(endCz);
    const appendGoal = reached && targetExact && (gx - endX) ** 2 + (gz - endZ) ** 2 > 1e-6;
    const alreadyCheckedLast = appendGoal || (!targetExact && posOpen && reached);

    return this.#pickWaypoint(px, pz, posOpen, len, gx, gz, appendGoal, alreadyCheckedLast);
  }

  #cellX(cx) {
    return this.#minX + (cx + 0.5) * this.#stepX;
  }

  #cellZ(cz) {
    return this.#minZ + (cz + 0.5) * this.#stepZ;
  }

  #cellPoint(idx) {
    const cx = idx % this.#cols;
    const cz = (idx - cx) / this.#cols;
    return { x: this.#cellX(cx), z: this.#cellZ(cz) };
  }

  #toCol(x) {
    const c = Math.floor((x - this.#minX) / this.#stepX);
    return c < 0 ? 0 : c >= this.#cols ? this.#cols - 1 : c;
  }

  #toRow(z) {
    const r = Math.floor((z - this.#minZ) / this.#stepZ);
    return r < 0 ? 0 : r >= this.#rows ? this.#rows - 1 : r;
  }

  #isOpen(idx) {
    let v = this.#walk[idx];
    if (v === 0) {
      const cx = idx % this.#cols;
      const cz = (idx - cx) / this.#cols;
      v = this.#canStand(this.#cellX(cx), this.#cellZ(cz)) ? 2 : 1;
      this.#walk[idx] = v;
    }
    return v === 2;
  }

  #lineClear(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist <= 1e-6) return true;
    const steps = Math.max(2, Math.ceil(dist / LOS_STEP));
    let s = 1;
    while (s * 2 < steps) s *= 2;
    for (; s >= 1; s >>= 1) {
      const inc = s * 2;
      for (let i = s; i < steps; i += inc) {
        const t = i / steps;
        if (!this.#canStand(ax + dx * t, az + dz * t)) return false;
      }
    }
    return true;
  }

  #findNearest(tx, tz, requiredComp) {
    const cols = this.#cols;
    const rows = this.#rows;
    const baseCx = this.#toCol(tx);
    const baseCz = this.#toRow(tz);
    const baseIdx = baseCz * cols + baseCx;

    if (requiredComp !== 0) {
      if (this.#comp[baseIdx] === requiredComp) return baseIdx;
    } else if (this.#isOpen(baseIdx)) {
      return baseIdx;
    }

    let bestIdx = -1;
    let bestD2 = Infinity;
    const check = (idx, cx, cz) => {
      if (requiredComp !== 0) {
        if (this.#comp[idx] !== requiredComp) return;
      } else if (!this.#isOpen(idx)) {
        return;
      }
      const dx = this.#cellX(cx) - tx;
      const dz = this.#cellZ(cz) - tz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2 - EPS || (Math.abs(d2 - bestD2) <= EPS && (bestIdx === -1 || idx < bestIdx))) {
        bestD2 = d2;
        bestIdx = idx;
      }
    };

    const maxR = Math.max(baseCx, cols - 1 - baseCx, baseCz, rows - 1 - baseCz);
    for (let r = 1; r <= maxR; r++) {
      if (bestIdx !== -1) {
        const minDist = (r - 0.5) * this.#minStep;
        if (minDist * minDist > bestD2 + EPS) break;
      }
      const x0 = Math.max(0, baseCx - r);
      const x1 = Math.min(cols - 1, baseCx + r);
      if (baseCz - r >= 0) {
        const cz = baseCz - r;
        const off = cz * cols;
        for (let cx = x0; cx <= x1; cx++) check(off + cx, cx, cz);
      }
      if (baseCz + r < rows) {
        const cz = baseCz + r;
        const off = cz * cols;
        for (let cx = x0; cx <= x1; cx++) check(off + cx, cx, cz);
      }
      const z0 = Math.max(0, baseCz - r + 1);
      const z1 = Math.min(rows - 1, baseCz + r - 1);
      if (baseCx - r >= 0) {
        const cx = baseCx - r;
        for (let cz = z0; cz <= z1; cz++) check(cz * cols + cx, cx, cz);
      }
      if (baseCx + r < cols) {
        const cx = baseCx + r;
        for (let cz = z0; cz <= z1; cz++) check(cz * cols + cx, cx, cz);
      }
    }
    return bestIdx;
  }

  #nextStamp() {
    if (this.#stamp === 0xffffffff) {
      this.#seen.fill(0);
      this.#closed.fill(0);
      this.#stamp = 0;
    }
    return ++this.#stamp;
  }

  #heuristic(cx, cz, tx, tz, sdx, sdz, sdNorm) {
    const adx = tx > cx ? tx - cx : cx - tx;
    const adz = tz > cz ? tz - cz : cz - tz;
    const h =
      adx > adz
        ? adz * this.#stepDiag + (adx - adz) * this.#stepX
        : adx * this.#stepDiag + (adz - adx) * this.#stepZ;
    const cross = Math.abs((cx - tx) * sdz - (cz - tz) * sdx) * sdNorm;
    return h * (1 + 1e-6) + cross * this.#minStep * 1e-7;
  }

  #heapPush(idx, f) {
    const p = this.#heapSize++;
    this.#heapIdx[p] = idx;
    this.#heapF[p] = f;
    this.#heapPos[idx] = p;
    this.#siftUp(p);
  }

  #siftUp(p) {
    const hIdx = this.#heapIdx;
    const hF = this.#heapF;
    const hPos = this.#heapPos;
    const idx = hIdx[p];
    const f = hF[p];
    while (p > 0) {
      const parent = (p - 1) >> 1;
      const pf = hF[parent];
      if (f > pf || (f === pf && idx >= hIdx[parent])) break;
      const pIdx = hIdx[parent];
      hIdx[p] = pIdx;
      hF[p] = pf;
      hPos[pIdx] = p;
      p = parent;
    }
    hIdx[p] = idx;
    hF[p] = f;
    hPos[idx] = p;
  }

  #heapPop() {
    const hIdx = this.#heapIdx;
    const hF = this.#heapF;
    const hPos = this.#heapPos;
    const top = hIdx[0];
    hPos[top] = -1;
    const last = --this.#heapSize;
    if (last > 0) {
      const idx = hIdx[last];
      const f = hF[last];
      let p = 0;
      const half = last >> 1;
      while (p < half) {
        let child = (p << 1) + 1;
        let cf = hF[child];
        let cIdx = hIdx[child];
        const right = child + 1;
        if (right < last) {
          const rf = hF[right];
          const rIdx = hIdx[right];
          if (rf < cf || (rf === cf && rIdx < cIdx)) {
            child = right;
            cf = rf;
            cIdx = rIdx;
          }
        }
        if (f < cf || (f === cf && idx <= cIdx)) break;
        hIdx[p] = cIdx;
        hF[p] = cf;
        hPos[cIdx] = p;
        p = child;
      }
      hIdx[p] = idx;
      hF[p] = f;
      hPos[idx] = p;
    }
    return top;
  }

  #relax(n, nx, nz, ng, cur, stamp, tx, tz, sdx, sdz, sdNorm) {
    if (this.#closed[n] === stamp) return;
    if (this.#seen[n] !== stamp) {
      this.#seen[n] = stamp;
      this.#gScore[n] = ng;
      this.#parent[n] = cur;
      this.#heapPush(n, ng + this.#heuristic(nx, nz, tx, tz, sdx, sdz, sdNorm));
    } else if (ng < this.#gScore[n] - EPS) {
      this.#gScore[n] = ng;
      this.#parent[n] = cur;
      const p = this.#heapPos[n];
      this.#heapF[p] = ng + this.#heuristic(nx, nz, tx, tz, sdx, sdz, sdNorm);
      this.#siftUp(p);
    }
  }

  #astar(startIdx, goalIdx, targetX, targetZ) {
    const stamp = this.#nextStamp();
    const cols = this.#cols;
    const rows = this.#rows;
    const gScore = this.#gScore;
    const parent = this.#parent;
    const closed = this.#closed;
    const popped = this.#pathBuf;

    const sx = startIdx % cols;
    const sz = (startIdx - sx) / cols;
    const tx = goalIdx % cols;
    const tz = (goalIdx - tx) / cols;
    const sdx = sx - tx;
    const sdz = sz - tz;
    const sdNorm = 1 / (Math.hypot(sdx, sdz) + 1);
    const stepX = this.#stepX;
    const stepZ = this.#stepZ;
    const stepDiag = this.#stepDiag;

    this.#heapSize = 0;
    this.#seen[startIdx] = stamp;
    gScore[startIdx] = 0;
    parent[startIdx] = -1;
    this.#heapPush(startIdx, this.#heuristic(sx, sz, tx, tz, sdx, sdz, sdNorm));

    let reached = false;
    let bestIdx = startIdx;
    let bestD2 = (this.#cellX(sx) - targetX) ** 2 + (this.#cellZ(sz) - targetZ) ** 2;
    let bestG = 0;
    let popCount = 0;

    while (this.#heapSize > 0) {
      const cur = this.#heapPop();
      closed[cur] = stamp;
      popped[popCount++] = cur;

      if (cur === goalIdx) {
        reached = true;
        break;
      }

      const cx = cur % cols;
      const cz = (cur - cx) / cols;
      const curG = gScore[cur];

      const dxT = this.#cellX(cx) - targetX;
      const dzT = this.#cellZ(cz) - targetZ;
      const d2 = dxT * dxT + dzT * dzT;
      if (
        d2 < bestD2 - EPS ||
        (Math.abs(d2 - bestD2) <= EPS &&
          (curG < bestG - EPS || (Math.abs(curG - bestG) <= EPS && cur < bestIdx)))
      ) {
        bestD2 = d2;
        bestG = curG;
        bestIdx = cur;
      }

      const openE = cx + 1 < cols && this.#isOpen(cur + 1);
      const openW = cx > 0 && this.#isOpen(cur - 1);
      const openS = cz + 1 < rows && this.#isOpen(cur + cols);
      const openN = cz > 0 && this.#isOpen(cur - cols);

      if (openE) this.#relax(cur + 1, cx + 1, cz, curG + stepX, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      if (openW) this.#relax(cur - 1, cx - 1, cz, curG + stepX, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      if (openS) this.#relax(cur + cols, cx, cz + 1, curG + stepZ, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      if (openN) this.#relax(cur - cols, cx, cz - 1, curG + stepZ, cur, stamp, tx, tz, sdx, sdz, sdNorm);

      // Diagonal moves require both flanking cardinal neighbors to be open (no corner cutting).
      if (openE && openS && this.#isOpen(cur + cols + 1)) {
        this.#relax(cur + cols + 1, cx + 1, cz + 1, curG + stepDiag, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      }
      if (openW && openS && this.#isOpen(cur + cols - 1)) {
        this.#relax(cur + cols - 1, cx - 1, cz + 1, curG + stepDiag, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      }
      if (openE && openN && this.#isOpen(cur - cols + 1)) {
        this.#relax(cur - cols + 1, cx + 1, cz - 1, curG + stepDiag, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      }
      if (openW && openN && this.#isOpen(cur - cols - 1)) {
        this.#relax(cur - cols - 1, cx - 1, cz - 1, curG + stepDiag, cur, stamp, tx, tz, sdx, sdz, sdNorm);
      }
    }

    if (!reached && this.#comp[startIdx] === 0) {
      if (this.#compSeq === 0x7ffffff0) {
        this.#comp.fill(0);
        this.#compSeq = 0;
      }
      const cid = ++this.#compSeq;
      for (let i = 0; i < popCount; i++) {
        this.#comp[popped[i]] = cid;
      }
    }

    let len = 0;
    let node = reached ? goalIdx : bestIdx;
    while (node !== -1) {
      popped[len++] = node;
      node = parent[node];
    }
    for (let l = 0, r = len - 1; l < r; l++, r--) {
      const tmp = popped[l];
      popped[l] = popped[r];
      popped[r] = tmp;
    }
    return { len, reached };
  }

  #pickWaypoint(px, pz, posOpen, len, finalX, finalZ, appendGoal, alreadyCheckedLast) {
    const path = this.#pathBuf;
    const cols = this.#cols;
    const wpX = (i) => (i === len ? finalX : this.#cellX(path[i] % cols));
    const wpZ = (i) => {
      if (i === len) return finalZ;
      const idx = path[i];
      return this.#cellZ((idx - (idx % cols)) / cols);
    };

    if (!posOpen) {
      return { x: wpX(0), z: wpZ(0) };
    }

    const total = appendGoal ? len + 1 : len;
    if (total <= 1) {
      return { x: wpX(0), z: wpZ(0) };
    }

    const lastIdx = total - 1;
    if (!alreadyCheckedLast && this.#lineClear(px, pz, wpX(lastIdx), wpZ(lastIdx))) {
      return { x: wpX(lastIdx), z: wpZ(lastIdx) };
    }

    const maxIdx = total - 2;
    let lo = 0;
    let hi = maxIdx;
    let foundBlocked = false;

    if (maxIdx > 0) {
      let step = 1;
      while (lo + step <= maxIdx) {
        const probe = lo + step;
        if (this.#lineClear(px, pz, wpX(probe), wpZ(probe))) {
          lo = probe;
          step <<= 1;
        } else {
          hi = probe;
          foundBlocked = true;
          break;
        }
      }
      if (!foundBlocked && lo < maxIdx) {
        if (this.#lineClear(px, pz, wpX(maxIdx), wpZ(maxIdx))) {
          lo = maxIdx;
        } else {
          hi = maxIdx;
          foundBlocked = true;
        }
      }
      if (foundBlocked) {
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (this.#lineClear(px, pz, wpX(mid), wpZ(mid))) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
      }
    }

    if (lo === 0) {
      const x0 = wpX(0);
      const z0 = wpZ(0);
      if ((x0 - px) ** 2 + (z0 - pz) ** 2 <= 1e-4) {
        return { x: wpX(1), z: wpZ(1) };
      }
      return { x: x0, z: z0 };
    }
    return { x: wpX(lo), z: wpZ(lo) };
  }
}

// Cosmetic meshes are assembled from unindexed parts. Compact only the
// finished static mesh. A fold, face seam or uniform trim must keep its own
// normal, vertex color and material even when two corners share a position.
const bits = (a) => new Uint32Array(a.buffer, a.byteOffset, a.length);
function same3(src, i, j) {
  return src[i] === src[j] && src[i + 1] === src[j + 1] && src[i + 2] === src[j + 2];
}

export function indexCostume(attrs) {
  const { position, normal, color, mt } = attrs;
  if (
    Object.keys(attrs).length !== 4 ||
    ![position, normal, color, mt].every((a) => a instanceof Float32Array)
  )
    return null;
  const count = mt.length;
  // Keep indices below WebGL's reserved 0xffff primitive restart value.
  if (
    count < 240 ||
    count > 65535 ||
    count % 3 ||
    [position, normal, color].some((a) => a.length !== 3 * count)
  )
    return null;
  const p = bits(position),
    n = bits(normal),
    c = bits(color),
    m = bits(mt);
  // The original vertex is 40 bytes. Each index adds 2. Require 10% savings.
  const limit = Math.floor(count * 0.85);
  let size = 512;
  while (size < 2 * limit) size *= 2;
  const mask = size - 1,
    table = new Uint16Array(size);
  const first = new Uint16Array(limit),
    index = new Uint16Array(count);
  let used = 0;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    // The table only suggests a match. Compare all ten words, including
    // sign bits, before reusing an index. Linear probing preserves order.
    let h = Math.imul(p[k] ^ 2166136261, 16777619);
    h = Math.imul(h ^ p[k + 1], 16777619);
    h = Math.imul(h ^ p[k + 2], 16777619);
    h = Math.imul(h ^ n[k] ^ m[i], 16777619);
    let slot = (h ^ (h >>> 16)) & mask;
    while (table[slot]) {
      const j = first[table[slot] - 1],
        q = j * 3;
      if (m[i] === m[j] && same3(p, k, q) && same3(n, k, q) && same3(c, k, q)) break;
      slot = (slot + 1) & mask;
    }
    if (!table[slot]) {
      if (used === limit) return null;
      first[used++] = i;
      table[slot] = used;
    }
    index[i] = table[slot] - 1;
  }
  function pack(src, width) {
    const data = new Uint32Array(used * width);
    for (let i = 0; i < used; i++) {
      const from = first[i] * width;
      for (let a = 0; a < width; a++) data[i * width + a] = src[from + a];
    }
    return new Float32Array(data.buffer);
  }
  return { index, position: pack(p, 3), normal: pack(n, 3), color: pack(c, 3), mt: pack(m, 1) };
}

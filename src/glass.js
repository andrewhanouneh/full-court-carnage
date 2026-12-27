import * as T from 'three';

// A single instanced draw for the two triangles in each pane. Keep the rim playable.
export function breakaway(hoop, board) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0], 3));
  geo.computeVertexNormals();
  const pieces = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0xb5edff,
      emissive: 0x335272,
      metalness: 0.28,
      roughness: 0.12,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
    80,
  );
  pieces.frustumCulled = false;
  pieces.visible = false;
  hoop.add(pieces);
  const chip = new T.Object3D();
  const shards = Array.from({ length: 80 }, (_, i) => ({
    x: ((Math.floor(i / 2) % 8) - 3.5) * 0.23,
    y: (Math.floor(i / 16) - 2) * 0.216,
    vx: Math.random() * 5 - 2.5,
    vy: Math.random() * 4,
    vz: Math.random() * 6 - 3,
    spin: Math.random() * 15 - 7,
  }));
  hoop.board = board;
  hoop.repair = () => {
    hoop.broken = 0;
    board.visible = true;
    board.scale.setScalar(1);
    pieces.visible = false;
  };
  hoop.repair();
  hoop.shatter = () => {
    if (hoop.broken > 0) return false;
    board.visible = false;
    hoop.broken = 4;
    pieces.visible = true;
    return true;
  };
  hoop.tickGlass = (dt) => {
    if (!hoop.broken) return;
    hoop.broken = Math.max(0, hoop.broken - dt);
    const t = 4 - hoop.broken;
    if (t < 1.3) {
      for (let i = 0; i < shards.length; i++) {
        const f = shards[i];
        const y = board.position.y + f.y + t * (f.vy - 9.5 * t);
        chip.position.set(f.x + f.vx * t, Math.max(0.045, y), board.position.z + f.vz * t);
        chip.rotation.set(t * f.spin, t * f.vx * 3, Math.PI * (i % 2) + f.vz * t);
        chip.scale.set(0.23, 0.216, 1).multiplyScalar(Math.min(1, (1.3 - t) * 3));
        chip.updateMatrix();
        pieces.setMatrixAt(i, chip.matrix);
      }
      pieces.instanceMatrix.needsUpdate = true;
    } else pieces.visible = false;
    if (hoop.broken < 0.3) {
      board.visible = true;
      board.scale.y = 1 - hoop.broken / 0.3;
    }
    if (!hoop.broken) hoop.repair();
  };
}

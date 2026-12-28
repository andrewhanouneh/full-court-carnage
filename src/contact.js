import * as T from 'three';
import { canvasTex } from './util.js';

// One draw for all floor contacts. Airborne characters have softer, wider prints.
export function floorContacts(scene) {
  const texture = canvasTex(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'white');
    grad.addColorStop(0.5, 'rgba(255,255,255,.53)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  });
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    color: 0x100b19,
    opacity: 0.56,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, 64);
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float vWeight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWeight=instanceMatrix[1].y;',
      );
    shader.fragmentShader =
      'varying float vWeight;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.a*=vWeight;',
      );
  };
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const matrix = new T.Matrix4();
  let terrain;
  function stamp(p, size) {
    const y=Math.max(terrain?.height(p.x,p.z)||0,terrain?.wild?.support(p.x,p.z,p.y)||0),h=p.y-y;
    if (mesh.count >= 64 || h > 3 || h < -0.1) return;
    const span = size * (1 + 0.12 * h);
    matrix.makeScale(span, Math.max(0.01, 1 - h * 0.33), span * 0.78).setPosition(p.x, y+0.023, p.z);
    mesh.setMatrixAt(mesh.count++, matrix);
  }
  return (game) => {
    mesh.count = 0;
    if (game) {
      terrain=game.arena?.terrain;
      for (const c of game.clowns) stamp(c.pos, 1.7 * c.c.scale);
      for (const m of game.net.mates.values()) stamp(m.pos, 1.55);
      for (const o of game.streakObjs)
        if (o.special) stamp(o.m.position, o.special === 'bus' ? 3.5 : o.special === 'clock' ? 0.9 : 2);
      if (!game.holding) stamp(game.ball.pos, 0.62);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

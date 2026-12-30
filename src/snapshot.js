import { PerspectiveCamera, Vector3 } from 'three';
import { $ } from './ui.js';
export function booth(g) {
  const b = document.createElement('button');
  b.className = 'alt';
  b.textContent = 'Photo booth';
  b.id = 'snapOpen';
  $('bResume').after(b);
  const dialog = document.createElement('dialog');
  dialog.id = 'snapshot';
  dialog.style.cssText =
    'width:min(90vw,860px);max-height:90dvh;background:#190f32;color:white;border:2px solid #ffd12a;overflow:auto';
  dialog.innerHTML = `<canvas style="display:block;width:100%;max-height:52vh;object-fit:contain"></canvas>
 <div class="row"><label>Orbit<input type="range" min="-180" max="180" value="15"></label><label>Height<input type="range" min="0" max="22" value="5"></label><label>Zoom<input type="range" min="2" max="22" value="8"></label></div>
 <div class="row"><button id="subject">Next subject</button><button id="pose">Change pose</button><button id="downloadShot">Save PNG</button><button id="closeShot">Back</button></div>`;
  document.body.append(dialog);
  const canvas = dialog.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    cam = new PerspectiveCamera(52, 1, 0.1, 250);
  let chosen = 0,
    pose = 0;
  function take() {
    if (!dialog.open || !ctx || !g?.canvas || !(g.canvas.width > 0) || !(g.canvas.height > 0)) return;
    const clowns = Array.isArray(g.clowns) ? g.clowns : [];
    const objs = [g.ball?.mesh, g.mad?.apoc?.car?.root, ...clowns.map((c) => c?.c?.root)].filter(
      (o) => o?.parent && o.visible,
    );
    const obj = objs.length ? objs[((chosen % objs.length) + objs.length) % objs.length] : null;
    const target = obj
      ? obj.getWorldPosition(new Vector3())
      : g.player?.pos
        ? g.player.pos.clone()
        : new Vector3();
    if (obj && obj !== g.ball?.mesh) target.y += 1;
    const rawInputs = [...dialog.querySelectorAll('input')].map((el) => Number(el.value));
    const clampNum = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
    const az = clampNum(rawInputs[0], -180, 180, 15);
    const h = clampNum(rawInputs[1], 0, 22, 5);
    const r = clampNum(rawInputs[2], 2, 22, 8);
    const a = (az * Math.PI) / 180;
    cam.position.copy(target).add(new Vector3(Math.sin(a) * r, h - 1, Math.cos(a) * r));
    cam.aspect = g.canvas.width / g.canvas.height;
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    const quat = obj?.quaternion.clone();
    try {
      if (obj) {
        obj.rotateY(pose * 0.7);
        obj.rotateZ(Math.sin(pose) * 0.66);
      }
      g.r.setRenderTarget(null);
      g.r.render(g.scene, cam);
      canvas.width = g.canvas.width;
      canvas.height = g.canvas.height;
      ctx.drawImage(g.canvas, 0, 0);
    } finally {
      if (obj && quat) obj.quaternion.copy(quat);
    }
  }
  b.onclick = () => {
    chosen = g.mad?.apoc ? 1 : 0;
    pose = 0;
    dialog.showModal();
    take();
  };
  dialog.oninput = take;
  $('subject').onclick = () => {
    chosen++;
    take();
  };
  $('pose').onclick = () => {
    pose++;
    take();
  };
  $('downloadShot').onclick = () => {
    if (!(canvas.width > 0) || !(canvas.height > 0)) return;
    try {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'whymania.png';
      a.click();
    } catch { /* canvas tainted or unavailable */ }
  };
  $('closeShot').onclick = () => dialog.close();
  g.closeShot = () => dialog.close();
}

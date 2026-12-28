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
    if (!dialog.open) return;
    const objs = [g.ball?.mesh, g.mad?.apoc?.car.root, ...g.clowns.map((c) => c.c?.root)].filter(
      (o) => o?.parent && o.visible,
    );
    const obj = objs[chosen % objs.length];
    const target = obj ? obj.getWorldPosition(new Vector3()) : g.player.pos.clone();
    if (obj && obj !== g.ball?.mesh) target.y += 1;
    const [az, h, r] = [...dialog.querySelectorAll('input')].map((el) => +el.value);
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
      if (obj) obj.quaternion.copy(quat);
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
    const a = document.createElement('a');
    a.href = canvas.toDataURL();
    a.download = 'whymania.png';
    a.click();
  };
  $('closeShot').onclick = () => dialog.close();
  g.closeShot = () => dialog.close();
}

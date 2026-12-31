// A clip is always an opt-in render of the replay canvas. Keep it in this
// dialog until the player saves it. No microphone, display capture or upload.
export function cutRoom({ dialog, canvas, controls, reset, stop, mode, es }) {
  const text = (a, b) => (es ? b : a);
  const node = (tag, id, message = '') => {
    const el = document.createElement(tag);
    el.textContent = message;
    el.id = id;
    return el;
  };
  const bar = node('aside', 'clipEdit');
  const cut = node('button', 'makeClip');
  const save = node('button', 'saveClip', text('Save video', 'Guardar vídeo'));
  const notice = node('span', 'clipStatus');
  notice.setAttribute('role', 'status');
  save.hidden = true;
  bar.append(cut, save, notice);
  dialog.append(bar);
  const action = text('Make a clip', 'Crear un clip');
  const hint = text('Silent video of this replay only.', 'Vídeo sin sonido de esta repetición.');
  const failure = text(
    'Video unavailable. Try the front page instead.',
    'No hay vídeo. Prueba a crear una portada.',
  );
  cut.textContent = action;
  notice.textContent = hint;
  let mime;
  try {
    if (canvas.captureStream && window.MediaRecorder)
      mime = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
  } catch {}
  bar.hidden = !mime;
  let active = null,
    file = null,
    watch,
    link;
  const clear = () => {
    if (link) URL.revokeObjectURL(link);
    file = link = null;
    save.hidden = true;
  };
  const finish = (job, message, completed = false) => {
    if (!job || active !== job) return;
    active = null;
    clearTimeout(watch);
    const recorder = job.recorder;
    if (recorder) {
      recorder.ondataavailable = recorder.onerror = recorder.onstop = null;
      if (recorder.state !== 'inactive')
        try {
          recorder.stop();
        } catch {}
    }
    for (const track of job.stream?.getTracks() || []) track.stop();
    controls.forEach((c) => (c.disabled = false));
    cut.textContent = action;
    if (completed && job.samples > 1 && job.parts.length) {
      file = new Blob(job.parts, { type: recorder.mimeType || mime });
      link = URL.createObjectURL(file);
      save.hidden = false;
      message = text('Ready. Only you have this copy.', 'Listo. Solo tú tienes esta copia.');
    }
    notice.textContent = message;
    stop();
  };
  const end = () => {
    const job = active;
    if (!job || job.ending) return;
    job.ending = true;
    notice.textContent = text('Finishing clip…', 'Terminando el clip…');
    try {
      job.recorder.stop();
    } catch {
      finish(job, failure);
    }
  };
  // The GPU clears the WebGL drawing buffer after compositing. Copy each shot
  // synchronously, including frame zero, before asking the encoder to sample it.
  const frame = (label, seconds) => {
    const job = active;
    if (!job || job.ending) return;
    try {
      const ctx = job.ctx;
      ctx.drawImage(canvas, 0, 0);
      ctx.fillStyle = '#121431d9';
      ctx.fillRect(19, 19, 116, 33);
      ctx.fillStyle = '#afffe6';
      ctx.font = '900 17px system-ui';
      ctx.fillText('WHY TV', 30, 42);
      ctx.fillStyle = '#ff5877';
      ctx.beginPath();
      ctx.arc(119, 36, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121431d9';
      ctx.font = 'bold 19px system-ui';
      const width = Math.min(720, Math.ceil(ctx.measureText(label).width));
      ctx.fillRect(19, 478, width + 26, 41);
      ctx.fillStyle = '#fff4cf';
      ctx.fillText(label, 32, 505, 720);
      ctx.fillStyle = '#121431d9';
      ctx.fillRect(849, 19, 92, 33);
      ctx.fillStyle = '#fff';
      ctx.fillText(seconds.toFixed(1) + 's', 862, 43, 65);
      job.samples++;
      if (job.recorder) {
        job.track?.requestFrame?.();
        return;
      }
      job.stream = ctx.canvas.captureStream(30);
      job.track = job.stream.getVideoTracks()[0];
      const recorder = (job.recorder = new MediaRecorder(job.stream, {
        mimeType: mime,
        videoBitsPerSecond: 4400000,
      }));
      recorder.ondataavailable = (e) => {
        if (active === job && e.data?.size) job.parts.push(e.data);
      };
      recorder.onerror = () => finish(job, failure);
      recorder.onstop = () => finish(job, failure, job.ending);
      recorder.start();
      // Force a fresh paint after stream creation, even on a one-frame cut.
      ctx.fillStyle = '#ff5877';
      ctx.fillRect(19, 52, 116, 3);
      job.track?.requestFrame?.();
    } catch {
      finish(job, failure);
    }
  };
  const cancel = () => finish(active, hint);
  cut.onclick = () => {
    if (active) {
      cancel();
      return;
    }
    clear();
    const job = (active = { samples: 0, parts: [] });
    try {
      const stage = document.createElement('canvas');
      stage.width = canvas.width;
      stage.height = canvas.height;
      job.ctx = stage.getContext('2d', { alpha: false });
      if (!job.ctx) throw Error('No local buffer');
      controls.forEach((c) => (c.disabled = true));
      reset();
      cut.textContent = text('Cancel clip', 'Cancelar clip');
      notice.textContent = text('Making your silent highlight…', 'Creando tu vídeo sin sonido…');
      watch = setTimeout(() => finish(job, failure), 50000);
    } catch {
      finish(job, failure);
    }
  };
  save.onclick = () => {
    if (!link) return;
    const anchor = document.createElement('a');
    anchor.href = link;
    anchor.download = 'Why-TV-' + mode + (file.type.includes('mp4') ? '.mp4' : '.webm');
    bar.append(anchor);
    anchor.click();
    anchor.remove();
  };
  return {
    get file() {
      return file;
    },
    get running() {
      return !!active;
    },
    end,
    frame,
    set visible(on) {
      bar.hidden = !on || !mime;
    },
    dispose() {
      cancel();
      clear();
      bar.remove();
    },
  };
}

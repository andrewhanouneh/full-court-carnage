import { shortName, playerLabel } from './botKit.js'
import { mailResult } from './postRun.js';
import { inBetween } from './replayMotion.js';
import { cutRoom } from './cutRoom.js';
import { spanish } from './disasterGuide.js';
import { resultsStyle } from './disasterResultsStyle.js';
import { Highlights } from './disasterHighlights.js';
import { frontPage, signalFor } from './disasterPress.js';
import * as T from 'three';
import { Studio } from './disasterView.js';
import { instruments, arenas, disasterFor } from './disasterData.js';

import { prizes } from './disasterPrizes.js';
export { prizes };
export function headline(q, b) {
  const player = shortName(b);
  if (!q.finished) return 'Local team takes a strategic snack break';
  if (!q.success) return player + ' files formal complaint against ' + arenas[q.map][0];
  if (b.revives)
    return b.revives === 1
      ? 'Local ghost back at work, still denied lunch'
      : 'Local ghost returns to work ' + b.revives + ' times, still denied lunch';
  if (b.breaks >= 4) return player + ' demolishes ' + b.breaks + ' structures, elected to zoning committee';
  if (q.type === 'city') return 'Town of ' + q.city.citizens + ' grants itself permission to exist';
  if (q.type === 'lab') return 'Vehicle passes inspection despite extensive evidence';
  if (q.type === 'party')
    return [
      'Foundation wins custody of house',
      'Financial district declares floor unsafe',
      'Pins demand legal representation',
      'Forecast upgraded to very personal',
      'Couch classified as military hardware',
      'Passenger regrets choosing the scenic route',
      'Toddler accepts last demand, issues another',
      'Local fridge turns out to be ' + player,
      'Shared brain approves eighth set of knees',
      'HOA outlaws roofs on Tuesdays',
      'Driver parks. Nation exhales.',
      'Ceremony described as technically binding',
      'Scientists find edge of town, again',
      'Yesterday complains about tomorrow',
      'Escaping building finally caught',
    ][q.index];
  if (q.boss.broken) return player + ' defeats ' + q.title + ' with a ' + instruments[b.tool];
  return player + ' saves ' + arenas[q.map][0] + ' with a ' + instruments[b.tool];
}
const el = (k, text, parent) => {
  const e = document.createElement(k);
  e.textContent = text;
  parent.append(e);
  return e;
};
const angles = ['Follow', 'Orbit', 'Overhead', 'Boss cam'];
export class Replay {
  frames = [];
  archive = new Highlights();
  next = 0;
  record(q, t, force = false) {
    if (!q?.ticked || (!force && t < this.next)) return;
    this.next = t + 0.095;
    // Snapshot game values only. No screen, input stream or microphone is recorded.
    const prev = this.frames.at(-1)?.q;
    if (prev && prev.round !== q.round) {
      this.pastEvents = (this.pastEvents || 0) + prev.events;
      this.archive.cut();
      this.frames.length = 0;
    }
    const frame = { q: structuredClone(q), t };
    this.archive.push(frame, signalFor(q, prev, this.focus ?? q.top ?? 0));
    this.frames.push(frame);
    if (this.frames.length > 98) this.frames.shift();
  }
  show(o) {
    const { m, q } = o;
    const b = q.crew[q.top] || q.crew[m.id];
    if (!b || !q.ticked) return;
    this.record(q, o.t, true);
    document.getElementById('ovT').textContent = q.success
      ? m.won
        ? 'Champions'
        : 'Final whistle'
      : 'Filed for review';
    document.getElementById('ovS').textContent =
      q.title + ' • ' + shortName(b) + ' • ' + b.points + ' pts • ' + b.ko + (b.ko === 1 ? ' KO' : ' KOs');
    const self = q.crew[m.id] || b;
    const stats = document.getElementById('ovStats');
    stats.replaceChildren();
    for (const [value, label] of [
      [self.points, 'Your points'],
      [self.ko, 'KOs'],
      [self.builds, 'Builds'],
      [self.revives, 'Returns'],
    ]) {
      const row = el('span', '', stats);
      el('b', String(value), row);
      row.append(value === 1 ? label.replace(/s$/, '') : label);
    }
    const parent = document.getElementById('ovXp');
    // Keep the front page and replay above the rest of the League summary.

    const page = (this.page = el('section', '', parent));
    page.id = 'edition20';
    parent.prepend(page);
    el('style', resultsStyle, page);
    el('strong', 'THE WHYOPOLIS TIMES   /   ' + disasterFor(q.mode).title, page);
    page.querySelector('strong').style.textWrap = 'pretty';
    el('h3', headline(q, b), page);
    const events = (this.pastEvents || 0) + q.events;
    const ws = (q.winners || []).map((i) => playerLabel(q, i)).join(' + ');
    el(
      'p',
      (ws ? 'Winners • ' + ws : 'No survivors on the podium') +
        ' · ' +
        events +
        (events === 1 ? ' disaster · ' : ' disasters · ') +
        q.city.sites.length +
        (q.city.sites.length === 1 ? ' lot · ' : ' lots · ') +
        (o.storageError ? 'Storage full' : m.host ? 'City saved' : 'Guest copy saved'),
      page,
    );
    if(q.post?.result) el('p',mailResult(q.post,spanish())+' • '+q.post.ours+' : '+q.post.theirs+' • '+disasterFor(q.post.mode).title,page);
    const play = el('button', 'Watch the replay', page);
    const clips = this.archive.clips();
    play.onclick = () => this.open(m.id, clips);
    el(
      'p',
      (clips.length
        ? clips.length + ' saved highlight' + (clips.length > 1 ? 's' : '') + ' in the replay. '
        : '') + 'Pick a shot and make the front page.',
      page,
    );
    const d = el('details', '', page);
    el('summary', 'The completely necessary awards', d);
    const records = prizes(q);
    for (const [title, id, score] of records) el('p', title + ' • ' + playerLabel(q, id) + ' • ' + score, d);
    for (const txt of q.feed.slice(0, 3)) el('p', txt, d);
  }
  open(id, clips = []) {
    if (!this.frames.length || this.dialog) return;
    const dialog = (this.dialog = el('dialog', '', document.body));
    dialog.id = 'reel20';
    const bar = el('div', '', dialog);
    const title = el('span', 'WHY TV   ', bar);
    const pause = el('button', 'Pause', bar);
    const view = el('select', '', bar);
    view.ariaLabel = 'Replay camera';
    angles.forEach((s, i) => {
      const item = el('option', s, view);
      item.value = i;
    });
    view.value = 1;
    const actor = el('select', '', bar);
    actor.ariaLabel = 'Follow player';
    const final = this.frames.at(-1).q;
    const top = final.crew[final.top] || final.crew[id];
    const titleText = headline(final, top);
    const speed = el('button', '½ speed', bar),
      close = el('button', 'Close', bar);
    const nav = el('nav', '', dialog);
    const list = el('select', '', nav);
    list.ariaLabel = 'Replay highlights';
    const choices = [{ title: 'Final seconds', frames: this.frames, id }, ...clips];
    choices.forEach((c, i) => {
      const labels = {
        victory: 'Boss KO',
        boss: 'Phase change',
        revive: 'Resurrection',
        haunt: 'Afterlife',
        deck: 'Stuck the landing',
        cart: 'Impounded',
        flight: 'Liftoff',
        demolition: 'Demolition',
        storm: 'Disaster',
        checkpoint: 'Clear',
        goal: 'Objective',
        chain: 'Domino collapse',
        dare: 'Director’s dare',
        mail: 'Special delivery',
      };
      const label =
        (i && final.total > 1
          ? (final.total === 100 ? 'Day ' : 'Ch. ') + (c.frames.at(-1).q.chapter + 1) + ' • '
          : '') + (i ? (labels[c.kind] || 'Highlight') + ' • ' + playerLabel(c.frames.at(-1).q, c.id) : c.title);
      el('option', label, list).value = i;
    });
    list.hidden = clips.length === 0;
    const print = el('button', 'Make the front page', nav);
    const caption = el('p', '', dialog);
    const canvas = el('canvas', '', dialog);
    canvas.ariaLabel = 'Replay of the current match';
    const output = el('figure', '', dialog);
    output.hidden = true;
    const paper = el('canvas', '', output);
    paper.ariaLabel = 'The Whyopolis Times';
    const actions = el('div', '', output);
    const save = el('a', 'Save PNG', actions),
      back = el('button', 'Back to replay', actions);
    save.download = 'Whyopolis-Times-' + final.mode + '.png';
    let frames = this.frames,
      end = frames.at(-1);

    const scrub = el('input', '', dialog);
    scrub.type = 'range';
    scrub.min = 0;
    scrub.max = this.frames.length - 1;
    scrub.step = 1;
    scrub.value = 0;
    scrub.ariaLabel = 'Replay position';
    dialog.showModal();
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let animate = !reduced,
      rate = 0.5;
    pause.textContent = animate ? 'Pause' : 'Play';
    pause.onclick = () => {
      animate = !animate;
      pause.textContent = animate ? 'Pause' : 'Play';
    };
    speed.onclick = () => {
      rate = rate === 1 ? 0.5 : 1;
      speed.textContent = rate === 1 ? 'Normal speed' : '½ speed';
    };
    dialog.onclose = () => this.close();
    close.onclick = () => this.close();
    let renderer;
    try {
      renderer = this.renderer = new T.WebGLRenderer({ canvas, antialias: true });
    } catch {
      title.textContent = 'Replay needs WebGL. ';
      return;
    }
    renderer.setSize(960, 540, false);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const world = (this.world = new Studio({ low: true, still: reduced }));
    let start,
      at,
      last = -1,
      lastAt = -Infinity,
      stamp;
    const editor = this.editor = cutRoom({
      dialog, canvas, controls: [pause, view, actor, speed, list, print, scrub],
      mode: final.mode, es: spanish(),
      reset: () => {
        world.camUpdate = true;
        last = -1;
        at = start;
        animate = true;
        pause.textContent = 'Pause';
        stamp = performance.now();
      },
      stop: () => { animate = false; pause.textContent='Play'; }
    });
    const select = () => {
      const clip = choices[+list.value];
      caption.textContent = +list.value ? clip.title : titleText;
      frames = clip.frames;
      end = frames.at(-1);
      actor.replaceChildren();
      for (const a of Object.values(end.q.crew)) {
        el('option', playerLabel(end.q, a.id), actor).value = a.id;
      }
      actor.value = end.q.crew[clip.id] ? clip.id : Object.keys(end.q.crew)[0];
      scrub.max = frames.length - 1;
      scrub.value = 0;
      start = at = frames[0].t;
      editor.visible = end.t > start;
      last = -1;
      stamp = performance.now();
      world.camUpdate = true;
    };
    list.onchange = select;
    select();
    scrub.oninput = () => {
      at = frames[+scrub.value].t;
      last = -1;
      animate = false;
      pause.textContent = 'Play';
    };
    back.onclick = () => {
      output.hidden = true;
      editor.visible = end.t > start;
      caption.hidden = canvas.hidden = bar.hidden = nav.hidden = scrub.hidden = false;
      save.removeAttribute('href');
      last = -1;
      stamp = performance.now();
      print.focus();
    };
    const pilot = (q) => q.crew[actor.value] || q.crew[id] || Object.values(q.crew)[0];
    print.onclick = () => {
      animate = false;
      pause.textContent = 'Play';
      const frame = frames[+scrub.value],
        b = pilot(frame.q);
      const clip = +list.value ? choices[+list.value].title : '';
      try {
        // Render and copy in the same task. The WebGL buffer is transient.
        world.draw(frame.q, b, frame.t, renderer, 16 / 9, +view.value);
        if (!frontPage(paper, canvas, frame, b, clip, final, titleText)) throw Error('Canvas unavailable');
        save.href = paper.toDataURL('image/png');
        paper.ariaLabel = 'The Whyopolis Times. ' + (clip || titleText) + ' / ' + shortName(b);
        output.hidden = false;
        editor.visible = false;
        caption.hidden = canvas.hidden = bar.hidden = nav.hidden = scrub.hidden = true;
        back.focus();
      } catch {
        title.textContent = 'Photo unavailable';
      }
    };
    view.onchange = actor.onchange = () => {
      world.camUpdate = true;
      last = -1;
    };
    const draw = (now) => {
      if (!this.dialog || !dialog.isConnected) {
        this.close();
        return;
      }
      if (!output.hidden) {
        this.ticket = requestAnimationFrame(draw);
        return;
      }
      if (animate) {
        // Shader compilation, a stalled tab or a slow encoder can consume
        // the whole highlight in one paint. Keep the first frame, then
        // give even a short cut at least a dozen chances to reach the track.
        const elapsed = Math.max(0, now - stamp) * 0.001 * rate;
        if (!editor.running) at += elapsed;
        else if (last !== -1)
          at += at < end.t ? Math.min(elapsed, 0.12 * rate, (end.t - start) / 12) : elapsed;
      }
      stamp = now;
      if (editor.running && at >= end.t + 0.35 && last === frames.length-1) {
        animate = false;
        editor.end();
      } else if (!editor.running && at > end.t + 1) at = start;
      let i = frames.findIndex((item) => item.t >= at);
      if (i < 0) i = frames.length - 1;
      scrub.value = i;
      const smooth = animate && !reduced && i > 0;
      const t = smooth ? Math.min(at, end.t) : frames[i].t;
      if (i !== last || (smooth && (t - lastAt >= rate / 30 || t === end.t && lastAt !== t))) {
        const q = smooth ? inBetween(frames[i - 1], frames[i], t) : frames[i].q;
        lastAt = t;
        const b = pilot(q);
        if (i < last) world.camUpdate = true;
        world.draw(q, b, t, renderer, 16 / 9, +view.value);
        if (editor.running) editor.frame(playerLabel(q,b.id)+'  •  '+caption.textContent, Math.max(0,end.t-t));
        title.textContent = 'WHY TV  ' + Math.max(0, end.t - t).toFixed(1) + 's  ';
        last = i;
      }
      this.ticket = requestAnimationFrame(draw);
    };
    draw(stamp);
  }
  close() {
    cancelAnimationFrame(this.ticket);
    this.editor?.dispose();
    this.editor = null;
    this.dialog?.remove();
    this.dialog = null;
    this.world?.dispose();
    this.world = null;
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
  }
  dispose() {
    this.close();
    this.archive.reset();
    this.frames.length = 0;
    this.page?.remove();
    this.page = null;
  }
}

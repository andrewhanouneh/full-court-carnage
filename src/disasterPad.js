// The modal owns directional input. Leave the underlying title/score
// screen alone and dispatch the same changes as a keyboard selection.
export function modalPad(action) {
  const modal = document.querySelector('#botDraft[open],#reel20[open],#festival.edMenu[open],#festival.bdMenu[open],#bdFilm[open]');
  if (!modal) return false;
  if (action === 'back') {
    const back = modal.querySelector('figure:not([hidden]) button, #bdFilmExit');
    if (back) back.click();
    else modal.close();
    return true;
  }
  const choices = [...modal.querySelectorAll('button,summary,select,input,textarea,a[href]')].filter(
    (el) => !el.disabled && el.offsetWidth && el.offsetHeight,
  );
  if (!choices.length) return true;
  const a = document.activeElement,
    i = choices.indexOf(a);
  if (i < 0) {
    choices[0].focus();
    return true;
  }
  const horizontal = action === 'left' || action === 'right';
  const step = action === 'left' || action === 'up' ? -1 : 1;
  if ((horizontal || action === 'ok') && a.tagName === 'SELECT') {
    const n = a.options.length;
    for (let j = 1; j <= n; j++) {
      const k = (a.selectedIndex + j * step + n) % n;
      if (a.options[k].disabled || a.options[k].parentElement.disabled) continue;
      a.selectedIndex = k;
      a.dispatchEvent(new Event('input', { bubbles: true }));
      a.dispatchEvent(new Event('change', { bubbles: true }));
      break;
    }
  } else if (horizontal && a.type === 'range') {
    const stride = modal.id === 'bdFilm' ? 10 : 1;
    step > 0 ? a.stepUp(stride) : a.stepDown(stride);
    a.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (action === 'ok') a.click();
  else if (action !== 'start') choices[(i + step + choices.length) % choices.length].focus();
  return true;
}

// During play, LB opens a spatial tool grid. Suppress gameplay input for
// the whole tray frame, including the one in which A confirms a selection.
export function fieldPad(hud, action) {
  if (!action) return;
  if (action === 'back') {
    hud.toggle(false);
    return;
  }
  const { Close, Tray, Station, Watch } = hud.nodes;
  const a = document.activeElement;
  if (action === 'ok') {
    if (Tray.contains(a)) a.click();
    return;
  }
  const buttons = hud.buttons.filter(b=>!b.hidden);
  const columns = buttons.findIndex((e, i) => i > 0 && e.offsetTop > buttons[0].offsetTop);
  const index = buttons.indexOf(a);
  const step = action === 'left' || action === 'up' ? -1 : 1;
  let next;
  if (index < 0) {
    if (a === Station || a === Watch) {
      next =
        action === 'up'
          ? buttons.at(a === Station ? -2 : -1)
          : action === 'down'
            ? Close
            : a === Station
              ? Watch
              : Station;
    } else next = step < 0 ? Watch : buttons[0];
  } else {
    const i = index + step * ((action === 'up' || action === 'down') && columns > 0 ? columns : 1);
    next =
      i < 0 ? Close : i >= buttons.length ? (index === buttons.length - 1 ? Watch : Station) : buttons[i];
  }
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
}

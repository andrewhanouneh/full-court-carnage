import { gymMode } from './booked/bookedBridge.js';
import { disasterFor } from './disasterData.js';
import { spanish } from './disasterGuide.js';
const at = (id) => document.getElementById(id);
export function postLobby(n) {
  const relay = n.post;
  if (!relay || !at('lbModes')) return () => {};
  const panel = document.createElement('details');
  panel.id = 'postDesk';
  panel.innerHTML = `<summary></summary>
 <p></p>
 <div id="postRequest">
 <button type="button" class="alt" id="postOpen"></button>
 <div><label for="postCode"></label>
 <input id="postCode" type="text" spellcheck="false" autocomplete="off" autocapitalize="characters" maxlength="5">
 <button type="button" class="alt" id="postCall"></button></div></div>
 <span id="postNotice" aria-live="polite"></span>
 <div id="postActions"><button type="button" class="alt" id="postAccept"></button>
 <button type="button" class="alt" id="postCancel"></button></div>`;
  at('lbModes').after(panel);
  const css = document.createElement('style');
  css.textContent = `
 #lobby #postDesk{margin:12px auto 0;padding:12px 14px;border:1px solid #865898;border-radius:10px;color:#fff4d0;background:#291639;text-align:left;font:600 14px/1.35 system-ui}
 #postDesk summary{color:#ffdb74;cursor:pointer;padding:3px 0;font:800 16px/1.2 system-ui}
 #lobby #postDesk p{color:#f1eafb;font:550 14px/1.38 system-ui;max-width:60ch;margin:8px 0 12px}
 #lobby #postDesk #postCode{box-sizing:border-box;flex:1;width:108px;min-width:90px;max-width:145px;color:#fff;border:1px solid #9b80bd;background:#180e2a;text-align:center;letter-spacing:.12em;padding:9px;font:800 17px/1.22 system-ui;text-transform:uppercase}
 #lobby #postDesk button{font:720 15px system-ui;min-height:43px}
 #postRequest>div,#postActions,#postRequest{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
 #postRequest>div{flex:1}
 #postRequest label{flex:0 0 100%;color:#efd0ff}
 #postRequest{gap:15px;align-items:flex-end}
 #lobby #postAccept,#lobby #postOpen{background:#77efd5;color:#20162d}
 #postNotice:not(:empty){display:block;color:#78f8db;margin:12px 0 6px;font-weight:700;overflow-wrap:anywhere}
 @media(max-width:540px){#lobby #postRequest{display:grid;grid-template-columns:minmax(0,1fr)}}
 `;
  document.head.append(css);
  at('postOpen').onclick = () => relay.open();
  at('postCall').onclick = () => relay.call(at('postCode').value);
  at('postCode').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      at('postCall').click();
    }
  };
  at('postAccept').onclick = () => relay.agree();
  at('postCancel').onclick = () => {
    relay.close();
    at('postOpen').focus();
  };
  relay.paint = () => {
    const es = spanish(),
      t = (a, b) => (es ? b : a);
    const phase = relay.phase,
      go = at('bGo');
    const gym = gymMode(relay.mode);
    const floor = (mode) => mode === 317 ? t('Finals upstairs', 'Final arriba') : t('Zombies downstairs', 'Zombis abajo');
    const labels = {
      floor: t('Choose opposite floors of Double Booked.', 'Elijan pisos distintos de Doble reserva.'),
      left: t(
        'Other room disconnected. You can still play here.',
        'La otra sala se desconectó. Podéis seguir jugando aquí.',
      ),
      change: t(
        'The event changed. Link your rooms again.',
        'Cambió el evento. Vuelve a conectar las salas.',
      ),
      code: t('Enter the other room’s five letters.', 'Escribe las cinco letras de la otra sala.'),
      failed: gym ? t('No link. Ask the other host to open their floor.', 'Sin conexión. Pide al otro anfitrión que abra su piso.') : t(
        'No link. Ask the other host to open their mailbox.',
        'Sin conexión. Pide al otro anfitrión que abra su buzón.',
      ),
      timeout: t('Link expired. You can try again.', 'El enlace caducó. Puedes volver a intentarlo.'),
    };
    const rival = n.host ? relay.remote : relay.opponent;
    const title = gym ? t('Double Booked', 'Doble reserva') : t('Postage Due', 'Franqueo pendiente');
    const caption = rival
      ? [
          gymMode(rival.mode) ? floor(rival.mode) : disasterFor(rival.mode).title,
          rival.people +
            ' ' +
            t(rival.people === 1 ? 'person' : 'people', rival.people === 1 ? 'persona' : 'personas'),
          rival.bots + (rival.bots === 1 ? ' bot' : ' bots'),
        ].join(' • ')
      : '';
    panel.hidden = !n.on || n.bench.local || n.playing || !(n.host ? relay.eligible : rival);
    if (n.host) {
      go.disabled = n.mode === 'versus' && !n.mates.size;
      go.textContent = t('Start', 'Empezar');
    }
    if (panel.hidden) return;
    const paired = phase === 'paired';
    if (phase !== 'closed' || !n.host) panel.open = true;
    panel.querySelector('summary').textContent = title + ' • ' + (gym ? floor(relay.mode) : t('Room vs. room', 'Sala contra sala'));
    const clock=relay.mode===317?relay.lastPlay:rival?.lastPlay;
    const duration=clock==null?t('Upstairs sets the clock.', 'Arriba eligen la duración.'):
      clock?t('Last shot. 22 seconds left.','Último tiro. Quedan 22 segundos.'):
      t('Four 35-second quarters.','Cuatro tiempos de 35 segundos.');
    panel.querySelector('p').textContent = gym ? (
      (relay.mode === 317
        ? t('Link with Zombies downstairs. Drop the hoop so they can dunk or save Lou.', 'Conecta con los zombis de abajo. Suelta el aro para que la claven o salven a Lou.')
        : t('Link with the finals upstairs. Request the hoop or escort the crew to the bus.', 'Conecta con la final de arriba. Pide el aro o lleva al personal al autobús.')) +
        ' '+duration+t(' Both hosts must agree. Share codes only with friends.', ' Ambos anfitriones deben aceptar. Comparte códigos solo con amigos.')
    ) : t(
      'Race another crew to deliver three parcels. Each side plays its own event. Both hosts must agree. Share codes only with friends.',
      'Compite con otra sala por entregar tres paquetes. Cada sala juega su propio evento. Los dos anfitriones deben aceptar. Comparte códigos solo con amigos.',
    );
    panel.querySelector('label').textContent = t(
      'Or enter the other host’s code',
      'O escribe el código del otro anfitrión',
    );
    at('postRequest').hidden = !n.host || phase !== 'closed';
    at('postOpen').textContent = gym ? t('Open my floor', 'Abrir mi piso') : t('Open my mailbox', 'Abrir mi buzón');
    at('postCall').textContent = gym ? t('Link floors', 'Unir pisos') : t('Challenge', 'Desafiar');
    at('postAccept').hidden = phase !== 'offered';
    at('postAccept').textContent = gym ? t('Accept link', 'Aceptar enlace') : t('Accept challenge', 'Aceptar desafío');
    at('postCancel').hidden = phase === 'closed';
    at('postCancel').textContent =
      phase === 'offered' ? t('Decline', 'Rechazar') : t('Cancel link', 'Cancelar enlace');
    let status = labels[relay.message] || '';
    if (!n.host) status = (gym ? t('Other floor', 'Otro piso') : t('Challengers', 'Rivales')) + ' • ' + caption;
    else if (phase === 'open' && gym)
      status = t('Floor open. Give the other host this code ', 'Piso abierto. Dale este código al otro anfitrión ') + n.code + '.';
    else if (phase === 'open')
      status =
        t(
          'Mailbox open. Ask the other host to challenge ',
          'Buzón abierto. Pide al otro anfitrión que desafíe a ',
        ) +
        n.code +
        '.';
    else if (phase === 'offered') status = relay.code + ' • ' + caption;
    else if (phase === 'calling') status = t('Waiting for ', 'Esperando a ') + relay.code + '…';
    else if (paired) {
      status =
        relay.code +
        ' • ' +
        caption +
        ' • ' +
        (relay.theyReady
          ? t('They’re ready', gym ? 'El otro piso está listo' : 'Rivales listos')
          : t('Waiting for their host', 'Esperando al otro anfitrión'));
      go.textContent = relay.ready ? t('Ready', 'Listos') : gym ? t('Ready to play', 'Listos para jugar') : t('Ready to race', 'Listos para competir');
    }
    at('postNotice').textContent = status;
    if (n.host && phase !== 'closed') go.disabled = !paired || relay.ready;
  };
  return relay.paint;
}

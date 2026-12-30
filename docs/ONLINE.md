# Online play

## How it works

The person who opens the room is the host. Their game runs the clowns, the ball and the score, and sends the state to everyone 20 times a second. Everyone runs their own movement and aim. If the host leaves, the room closes.

A small matchmaking server introduces players to each other. After that, game traffic goes directly between them.

## Before a real launch

1. **Run your own matchmaking server.** The hosted web and app builds default to `play.whymania.com`, a PeerJS v1.5.5-compatible Cloudflare Worker + SQLite Durable Object (`server/cloudflare-worker.mjs`) using the WebSocket Hibernation API. The standalone offline HTML file (`dist/full-court-carnage.html`) falls back to the free public PeerJS cloud unless you set `window.FCC_SERVER` or `?server=host:port`.

   To run a local Node matchmaking server instead:

   ```bash
   npm run server
   ```

   It listens on port 9000 (change it with `PORT`). Put it behind HTTPS, then set the address in `src/index.html` before the game script and rebuild:

   ```html
   <script>window.FCC_SERVER = 'play.example.com'</script>
   ```

   You can try a server without rebuilding by opening the game with `?server=play.example.com`.

2. **Add a TURN relay.** Some networks block direct connections. A relay carries the traffic for those players. It costs money because all of their game data passes through it. Add it to `opts()` in `src/net.js` under `config.iceServers`.

3. **Hide IP addresses if you need to.** Direct connections show players each other's IP address. Set `config.iceTransportPolicy: 'relay'` with a TURN relay and nobody sees anybody's address.

4. **Do not hand out prizes or ranks yet.** The host's game decides the score, so a modified game can cheat. Ranked play needs a server that runs the match.

5. **Console and phone stores have their own rules** for online play: parental controls, reporting, and name filtering. The game strips odd characters from names but has no swear word filter. There is no chat.

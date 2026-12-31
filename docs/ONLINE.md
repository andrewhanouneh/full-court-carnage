# Online play

## How it works

The person who opens the room is the host. Their game runs the clowns, the ball and the score, and sends the state to everyone 20 times a second. Everyone runs their own movement and aim. The room closes if the host leaves. In Everything Disaster, a guest with a checkpoint can host a new room or switch to offline practice with bots. The current stage starts again from the saved checkpoint.

A small matchmaking server introduces players to each other. After that, game traffic goes directly between them.

## Building a squad

[Open the lobby](https://whymania.com/play/index.html?bench=online) and choose **Open a room**. A room holds the host and up to seven more people or bots. Reload everyone onto version 20. The fill selector sets the target **total**, including people. Selecting eight with two people adds six bots. A friend joining before the start replaces a bot if all eight seats are occupied. Bots have visible BOT labels and roles. They do not connect to the matchmaking service.

Only the host chooses skill, shuffles the bench and enables mid-match substitution. When a guest disconnects, an enabled substitute inherits their seat. Guests and hosts can call nearby teammates with T. In compatible team games, the host can cycle orders with Y. Solo bot practice creates no room code or network peer.

Select any bot in the lineup to pick another or trade two seats. A friend gets priority when joining. If there is room, your chosen player moves to a different seat. Shuffle clears these choices.

On the basketball court, look for a change of direction after a pump fake. Watch the hips on a crossover, stay close to a shooter stepping back and follow the receiver on a no-look pass. T calls for the ball when a teammate has it. In Zombies, Waffles favors rescues. If the only available rescuer is holding the ball, watch for the outlet pass.

## Everybody Is the Boss

In [the arena](https://whymania.com/play/index.html?series=225) or [Zombies](https://whymania.com/play/index.html?series=226), break a third of the giant’s armor to start a jump-rope round. Watch the countdown for your position and press Jump just before the stripe reaches your feet. The second break sends two ropes. Each clean jump earns 75 points, five coins and up to eight health. In Zombies it also blasts the horde within six meters. The giant blocks shots while the ropes are out, so clear nearby mobs. Teammates fire in bursts, and rookie pilots can mistime a jump. Damage and jump points count toward the arena crown.

A knockout turns you into a ghost for up to 16 seconds. Ropes pass through you and give no points until you return. Hold **H**, **RT** or **R2** to haunt four times and get back into the fight early. On touch, hold **Haunt**. Change your ghost role with **J**, left on the D-pad or **Role** on touch. Try the Angel to shield another player while you work your way back.

## Slow connections and graphics

A guest who stops moving while a frame loads can keep their seat over the same connection. If their browser actually leaves, the host can replace them with a bot when substitutes are enabled. While the court loads, an open connection gets up to a minute for its first second of movement updates. After that a silent connection normally expires after 20 seconds. A host drawing several very slow frames can wait up to 36 seconds from the last packet.

On Auto, a sustained slowdown can turn down shadows, glow, surface detail and anti-aliasing until the frame rate recovers. You can choose a fixed graphics setting in Settings. Reload the game to apply it.

## Postage Due

In an Everything Disaster event either host can open a mailbox. The other enters the first host's room code in **Room vs. room**. Both must approve and ready up. The two hosts keep separate simulations, saves, rosters and room codes. They exchange event number, human and bot counts, readiness, heartbeat and scores on a separate WebRTC connection. Only share codes with trusted players. Network addresses can be visible to the other host, just as in normal direct play. The host who opens the mailbox orders the stamps. A disconnect ends the derby without ending the underlying match.

## Hosting notes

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

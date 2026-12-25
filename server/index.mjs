// Your own matchmaking server. It only introduces players to each other; game traffic goes directly between them.
//   npm run server                     listens on 0.0.0.0:9000
//   PORT=8080 HOST=0.0.0.0 npm run server
// Players connect with  yourgame/?server=play.example.com  (put it behind HTTPS) or set window.FCC_SERVER in src/index.html.
import { PeerServer } from 'peer';
const port = +process.env.PORT || 9000, host = process.env.HOST || '0.0.0.0';
const s = PeerServer({ port, host, path: '/', proxied: true, allow_discovery: false, concurrent_limit: +process.env.LIMIT || 5000 }, () => console.log(`Matchmaking on ${host}:${port}`));
s.on('error', (e) => { console.error(e.message); process.exitCode = 1; });

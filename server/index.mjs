// Your own matchmaking server. It only introduces players to each other; game traffic goes directly between them.
//   npm run server                     listens on 0.0.0.0:9000
//   PORT=8080 HOST=0.0.0.0 npm run server
// Players connect with  yourgame/?server=play.example.com  (put it behind HTTPS) or set window.FCC_SERVER in src/index.html.
import { PeerServer } from 'peer';

const MAX_LIMIT = 100000;
const fail = (msg) => { console.error(`matchmaking: ${msg}`); process.exit(1); };

const parsePositiveInt = (raw, name, fallback, min, max) => {
  if (raw === undefined) return fallback;
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) fail(`${name} must be an integer between ${min} and ${max}, got "${raw}"`);
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < min || value > max) fail(`${name} must be between ${min} and ${max}, got "${raw}"`);
  return value;
};

const parseHost = (raw) => {
  if (raw === undefined) return '0.0.0.0';
  const host = String(raw).trim();
  if (!host || /[\s\u0000-\u001f\u007f]/.test(host) || host !== String(raw)) {
    fail(`HOST must be a non-empty hostname or IP without whitespace or control characters, got ${JSON.stringify(raw)}`);
  }
  return host;
};

const cliArgs = process.argv.slice(2);
if (cliArgs.length > 0) fail(`unexpected CLI arguments: ${cliArgs.join(' ')}`);

const port = parsePositiveInt(process.env.PORT, 'PORT', 9000, 1, 65535);
const host = parseHost(process.env.HOST);
const concurrentLimit = parsePositiveInt(process.env.LIMIT, 'LIMIT', 5000, 1, MAX_LIMIT);

const s = PeerServer({ port, host, path: '/', proxied: true, allow_discovery: false, concurrent_limit: concurrentLimit }, () => console.log(`Matchmaking on ${host}:${port}`));
s.on('error', (e) => { console.error(e.message); process.exitCode = 1; });

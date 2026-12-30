/**
 * Cloudflare Worker + SQLite Durable Object signaling server (PeerJS v1.5.5 compatible).
 * Uses the WebSocket Hibernation API so idle rooms stay within Cloudflare's Free tier.
 *
 * Routes:
 *   GET  /                    health JSON
 *   GET  /peerjs/id           returns a random PeerJS-compatible ID (text/plain)
 *   GET  /peerjs (WebSocket)  PeerJS signaling (?key=peerjs&id=...&token=...)
 */
import { DurableObject } from 'cloudflare:workers';

const PEER_KEY = 'peerjs';
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_CLIENTS = 5000;
const MAX_MSG_BYTES = 65536;
const RELAY_TYPES = new Set(['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE']);
const EXPIRE_TYPES = new Set(['OFFER', 'ANSWER', 'CANDIDATE']);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function withCors(body, init = {}) {
  const headers = new Headers(init.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(body, { ...init, headers });
}

function sendJson(ws, payload) {
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Socket already closed.
  }
}

export class MatchmakerHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('{"type":"HEARTBEAT"}', '{"type":"HEARTBEAT"}'),
    );
  }

  async fetch(request) {
    const upgrade = request.headers.get('Upgrade');
    if (!upgrade || upgrade.toLowerCase() !== 'websocket') {
      return withCors('Expected WebSocket upgrade', { status: 426 });
    }
    const url = new URL(request.url);
    const id = url.searchParams.get('id') || '';
    const token = url.searchParams.get('token') || '';
    if (!ID_RE.test(id) || !ID_RE.test(token)) {
      return withCors('Invalid peer id or token', { status: 400 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const sockets = this.ctx.getWebSockets();
    let existing = null;
    for (const ws of sockets) {
      const att = ws.deserializeAttachment();
      if (att && att.id === id) {
        existing = { ws, att };
        break;
      }
    }

    if (existing) {
      if (existing.att.token !== token) {
        server.accept();
        sendJson(server, { type: 'ID-TAKEN', payload: { msg: 'ID is taken' } });
        try {
          server.close(1008, 'ID is taken');
        } catch {
          // Ignore close error.
        }
        return new Response(null, { status: 101, webSocket: client });
      }
      try {
        existing.ws.close(1000, 'Replaced by reconnecting session');
      } catch {
        // Ignore close error.
      }
    } else if (sockets.length >= MAX_CLIENTS) {
      server.accept();
      sendJson(server, { type: 'ERROR', payload: { msg: 'Matchmaker is full' } });
      try {
        server.close(1013, 'Matchmaker is full');
      } catch {
        // Ignore close error.
      }
      return new Response(null, { status: 101, webSocket: client });
    }

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, token });
    sendJson(server, { type: 'OPEN' });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG_BYTES) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'HEARTBEAT') return;
    if (!RELAY_TYPES.has(msg.type)) return;
    if (typeof msg.dst !== 'string' || !ID_RE.test(msg.dst)) return;

    const me = ws.deserializeAttachment();
    if (!me || !me.id) return;

    let target = null;
    for (const candidate of this.ctx.getWebSockets()) {
      const att = candidate.deserializeAttachment();
      if (att && att.id === msg.dst) {
        target = candidate;
        break;
      }
    }

    if (target) {
      sendJson(target, {
        type: msg.type,
        src: me.id,
        dst: msg.dst,
        payload: msg.payload,
      });
    } else if (EXPIRE_TYPES.has(msg.type)) {
      sendJson(ws, { type: 'EXPIRE', src: msg.dst, dst: me.id });
    }
  }

  webSocketClose(ws) {
    try {
      ws.close(1000, 'Closed');
    } catch {
      // Ignore already-closed socket.
    }
  }

  webSocketError(ws) {
    try {
      ws.close(1011, 'Socket error');
    } catch {
      // Ignore already-closed socket.
    }
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return withCors(null, { status: 204 });
    }
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method !== 'GET') {
      return withCors('Method not allowed', { status: 405 });
    }

    if (path === '/') {
      return withCors(JSON.stringify({ name: 'Whymania Matchmaker', status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    if (path === `/${PEER_KEY}/id`) {
      return withCors(crypto.randomUUID(), {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    if (path === `/${PEER_KEY}`) {
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
        return withCors('Expected WebSocket upgrade', { status: 426 });
      }
      if (url.searchParams.get('key') !== PEER_KEY) {
        return withCors('Invalid key', { status: 403 });
      }
      const id = url.searchParams.get('id') || '';
      const token = url.searchParams.get('token') || '';
      if (!ID_RE.test(id) || !ID_RE.test(token)) {
        return withCors('Invalid peer id or token', { status: 400 });
      }
      const stub = env.HUB.getByName(PEER_KEY);
      return stub.fetch(request);
    }

    return withCors('Not found', { status: 404 });
  },
};

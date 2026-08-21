# Backend Fix — WebSocket Proxy Timeout (Socket.IO)

## Symptom

Flutter logs show:

- `server:connect_error => timeout`
- repeated socket reconnect attempts
- no signaling events (`user-joined`, `offer`, `answer`, `ice-candidate`)

REST API works, but Socket.IO handshake/upgrade is timing out.

---

## Goal

Make Socket.IO connection stable on production host:

- `https://interpretation-academy.anmka.com`
- path: `/api/socket.io` (or `/socket.io`, but pick one and keep it fixed)

---

## 1) Nginx config (required)

Use this in your server block:

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl http2;
    server_name interpretation-academy.anmka.com;

    # ... SSL cert config ...

    # Socket.IO (WebSocket + polling fallback)
    location /api/socket.io/ {
        proxy_pass http://127.0.0.1:3000;  # your node app
        proxy_http_version 1.1;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Important for long-lived socket
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        proxy_connect_timeout 60s;
        send_timeout 3600s;

        proxy_buffering off;
    }

    # REST API
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Notes:

- If backend serves Socket.IO at `/socket.io`, mirror that path in both Nginx and Flutter.
- Do not mix paths randomly between environments.

---

## 2) Socket.IO server init (must match proxy path)

```js
const io = new Server(httpServer, {
  path: '/api/socket.io',
  cors: {
    origin: ['https://interpretation-academy.anmka.com'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});
```

If you choose `/socket.io` instead, update both sides consistently.

---

## 3) Cloudflare checks (if enabled)

If domain is behind Cloudflare:

1. **Network -> WebSockets = ON**
2. Disable/relax aggressive WAF rules on `/api/socket.io/*`
3. Do not cache socket paths
4. Keep SSL mode compatible with origin cert setup

---

## 4) Auth middleware safety (avoid crash during handshake)

Never use non-null assertion on handshake fields.

```js
io.use((socket, next) => {
  try {
    const h = socket.handshake || {};
    const auth = h.auth || {};
    const query = h.query || {};
    const headers = h.headers || {};

    const token =
      auth.token ||
      auth.accessToken ||
      query.token ||
      query.access_token ||
      (typeof headers.authorization === 'string' &&
      headers.authorization.toLowerCase().startsWith('bearer ')
        ? headers.authorization.slice(7).trim()
        : '');

    if (!token) return next(new Error('missing token'));
    // verify token...
    next();
  } catch (e) {
    next(new Error(`auth failed: ${e?.message || 'unknown error'}`));
  }
});
```

---

## 5) Quick production verification

After deploy, verify:

- [ ] Nginx reload successful (`nginx -t` then reload)
- [ ] No `connect_error => timeout` in client logs
- [ ] Server logs show successful `connection` events
- [ ] `join -> user-joined -> offer -> answer -> ice-candidate` flow appears
- [ ] Flutter receives `onTrack` and audio works

---

## 6) Server-side diagnostics (temporary but useful)

```js
io.engine.on('connection_error', (err) => {
  console.error('engine connection_error', {
    code: err.code,
    message: err.message,
    context: err.context,
  });
});
```

This pinpoints whether failure is auth, path mismatch, proxy, or transport.


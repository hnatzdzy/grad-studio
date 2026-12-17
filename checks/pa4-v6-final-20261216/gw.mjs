// Port bridge for V6, run in a container on both the default bridge and the internal network:
// 3001 -> gs-v6f-api:3001 and 8025 -> gs-v6f-mail:8025 for this machine, and 443 -> the one
// gateway sandbox host the server must call (ZaloPay create/query), passed through untouched
// (TLS end to end). The API container resolves only that host to this bridge; nothing else.
import console from 'node:console';
import net from 'node:net';
for (const [port, host, to] of [
  [3001, 'gs-v6f-api', 3001],
  [8025, 'gs-v6f-mail', 8025],
  [443, 'sb-openapi.zalopay.vn', 443],
]) {
  net
    .createServer((client) => {
      const upstream = net.connect(to, host);
      client.pipe(upstream).pipe(client);
      const close = () => {
        client.destroy();
        upstream.destroy();
      };
      client.on('error', close);
      upstream.on('error', close);
    })
    .listen(port, '0.0.0.0');
}
console.info('bridge ready');

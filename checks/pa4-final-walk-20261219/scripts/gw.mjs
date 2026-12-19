// Port bridge for the final walk, in a container on both the default bridge and the internal
// network gs-fw: 3001 -> gs-fw-api:3001 and 8025 -> gs-fw-mail:8025 for this machine, and 443 ->
// the one gateway sandbox host the server must call (ZaloPay create/query), passed through
// untouched (TLS end to end). The API container resolves only that host to this bridge.
import console from 'node:console';
import net from 'node:net';
for (const [port, host, to] of [
  [3001, 'gs-fw-api', 3001],
  [8025, 'gs-fw-mail', 8025],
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

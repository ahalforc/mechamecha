import type { ViteDevServer } from 'vite';
import { defineConfig } from 'vite';

/** Runs the battle inside the dev server, so that `npm run dev` is all it takes. Editing something that only the server uses, or the protocol, starts it afresh. */
function battle() {
  type Host = import('./src/server/host.ts').Host;
  let host: Promise<Host> | null = null;
  return {
    name: 'battle',
    apply: 'serve' as const,
    configureServer(server: ViteDevServer) {
      const start = () => (host ??= server.ssrLoadModule('/src/server/host.ts').then((m) => new (m as { Host: new () => Host }).Host()));
      server.httpServer?.on('upgrade', (req, socket, head) => {
        if (!req.url?.startsWith('/battle')) return;
        start().then((h) => h.upgrade(req, socket, head), (e: Error) => { host = null; server.config.logger.error(`The battle did not start: ${e.stack ?? e.message}`); socket.destroy(); });
      });
      server.httpServer?.on('close', () => void host?.then((h) => h.close()));
      server.watcher.on('change', (file) => {
        // A page that speaks another version of the protocol would be turned away.
        if (!host || !(file.includes('/src/server/') || file.endsWith('/src/net/protocol.ts'))) return;
        const old = host;
        host = null;
        server.config.logger.info('The battle starts over with new rules.');
        void old.then((h) => h.close(), () => {});
      });
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [battle()],
  // The leading dot allows every address under this domain, so a new ngrok tunnel works without an edit here.
  server: { port: 5183, allowedHosts: ['.ngrok-free.app'] },
  // `vite build` makes the page, `vite build --ssr` the server: one file that needs nothing but Node.
  ssr: { noExternal: isSsrBuild ? true : [] },
  build: { target: isSsrBuild ? 'node22' : 'es2023', chunkSizeWarningLimit: 2500, outDir: isSsrBuild ? 'dist/server' : 'dist/client', copyPublicDir: false },
}));

// Runs a script of this folder the way the game would: through Vite, because the parts are found with import.meta.glob.
//   node tools/run.mjs balance guns mecha
import { createServer } from 'vite';

const [name, ...args] = process.argv.slice(2);
if (!name) { console.error('Which one? For example: node tools/run.mjs balance builds'); process.exit(1); }
const server = await createServer({ root: new URL('..', import.meta.url).pathname, configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try { await (await server.ssrLoadModule(`/tools/${name}.ts`)).main(args); } finally { await server.close(); }

import { forge, type Order, type Ware } from './smith.ts';

/** The other side of `game/forge.ts`. */
const post = postMessage as (m: unknown, give: Transferable[]) => void;
onmessage = ({ data: { n, order } }: MessageEvent<{ n: number; order: Order }>) => {
  const ware: Ware = forge(order), give = [ware.land, ware.cover].flatMap((l) => (l ? [l.pos.buffer, l.nor.buffer, l.uv.buffer, l.dat.buffer] : [])).concat((ware.portrait ? [ware.portrait] : []).concat(ware.paint ?? []).map((p) => p.buffer as ArrayBuffer));
  post({ n, ware }, give as Transferable[]);
};

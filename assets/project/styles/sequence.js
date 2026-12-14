import { create as createStyle } from './index.js';

// Keep only the active shot and its outgoing neighbour alive, even during subframe sampling.
export async function create(o) {
  const { ctx, canvas, w, h, shots } = o;
  const cache = new Map();
  async function draw(n, frame) {
    const shot = shots[n];
    if (!cache.has(n)) {
      const layer = canvas(w, h);
      const c = layer.getContext('2d');
      const paint = await createStyle({ ...o, ...shot, ctx: c });
      cache.set(n, { layer, c, paint });
    }
    const { layer, c, paint } = cache.get(n);
    c.reset();
    const t = frame.t - shot.at;
    const duration = (shots[n + 1]?.at ?? o.seconds) - shot.at;
    paint({ ...frame, t, p: Math.min(1, t / duration), i: Math.floor(t * o.fps) });
    ctx.drawImage(layer, 0, 0);
  }
  return async (frame) => {
    const n = shots.findLastIndex((s) => s.at <= frame.t);
    const { at, transition, blend } = shots[n];
    const mixing = n > 0 && frame.t < at + blend;
    for (const [key, item] of cache) {
      if (key !== n && (!mixing || key !== n - 1)) {
        item.paint.dispose();
        cache.delete(key);
      }
    }
    ctx.save();
    if (mixing) {
      await draw(n - 1, frame);
      const u = (frame.t - at) / blend,
        p = u * u * (3 - 2 * u);
      if (transition === 'fade') ctx.globalAlpha = p;
      else {
        ctx.beginPath();
        if (transition === 'iris') ctx.arc(w / 2, h / 2, (p * Math.hypot(w, h)) / 2, 0, Math.PI * 2);
        else {
          const x = (w + h * 0.2) * p;
          ctx.moveTo(0, 0);
          ctx.lineTo(x, 0);
          ctx.lineTo(x - h * 0.2, h);
          ctx.lineTo(0, h);
        }
        ctx.clip();
      }
    }
    await draw(n, frame);
    ctx.restore();
  };
}

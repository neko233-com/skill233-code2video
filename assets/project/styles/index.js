import { worlds } from './worlds.js';
import { design } from './design.js';
import { spatial } from './spatial.js';

export async function create(o) {
  const { w, h, ctx: c, canvas, style, seed } = o;
  const { family: f, variant: v, palette } = o.preset;
  const z = Math.min(w, h) / 1000,
    W = w / z,
    H = h / z,
    X = W / 2,
    Y = H / 2;
  const rng = (i) => {
    let n = Math.imul((i | 0) ^ seed, 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const box = (x, y, a, b, k) => {
    c.fillStyle = k;
    c.fillRect(x, y, a, b);
  };
  const path = (k, b = 0) => {
    if (b) {
      c.strokeStyle = k;
      c.lineWidth = b;
      c.stroke();
    } else {
      c.fillStyle = k;
      c.fill();
    }
  };
  const oval = (x, y, a, k, b = 0, d = a, r = 0) => {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.001, a), Math.max(0.001, d), r, 0, Math.PI * 2);
    path(k, b);
  };
  const poly = (points, k, b = 0) => {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (!b) c.closePath();
    path(k, b);
  };
  const tr = (x, y, r, s = 1) => {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
  };
  const end = () => c.restore();
  const grad = (y1, y2, ...colors) => {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  };
  const halo = (x, y, r, k) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, k);
    g.addColorStop(0.32, k + '63');
    g.addColorStop(1, k + '00');
    box(x - r, y - r, 2 * r, 2 * r, g);
  };
  const type = (
    s,
    x,
    y,
    size,
    col,
    font = '900 1px Arial',
    align = 'center',
    width = W * 0.91,
    outline = 0,
  ) => {
    c.save();
    c.font = font.replace('1px', size + 'px');
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.translate(x, y);
    const m = c.measureText(s).width;
    c.scale(Math.min(1, width / Math.max(1, m)), 1);
    if (outline) {
      c.strokeStyle = col;
      c.lineWidth = outline;
      c.strokeText(s, 0, 0);
    } else {
      c.fillStyle = col;
      c.fillText(s, 0, 0);
    }
    c.restore();
  };
  const grain = canvas(320, 320),
    pen = grain.getContext('2d'),
    texture = pen.createImageData(320, 320);
  for (let i = 0; i < texture.data.length; i += 4) {
    texture.data.fill(rng(i) * 255, i, i + 3);
    texture.data[i + 3] = f === 'print' ? 42 : 16;
  }
  pen.putImageData(texture, 0, 0);
  const pat = c.createPattern(grain, 'repeat');
  const env = {
    ...o,
    c,
    z,
    W,
    H,
    X,
    Y,
    f,
    v,
    P: palette,
    r: rng,
    box,
    path,
    oval,
    poly,
    tr,
    end,
    grad,
    halo,
    type,
  };
  const space = ['matter', 'kinetics', 'sculpt'].includes(f) ? await spatial(env) : null;
  const paint = ({ p, t, i }) => {
    const time = t * o.speed;
    c.save();
    c.scale(z, z);
    box(0, 0, W, H, palette[0]);
    c.lineJoin = 'round';
    const frame = { ...env, p, t: time, i };
    if (space) space(time);
    else if (['landscape', 'tide', 'metro', 'cosmos', 'botanic', 'architecture'].includes(f))
      worlds(frame);
    else design(frame);
    c.restore();
    c.save();
    c.fillStyle = pat;
    c.fillRect(0, 0, w, h);
    c.restore();
    if (f !== 'type' && (o.title || o.subtitle)) {
      c.save();
      c.scale(z, z);
      let y = H * 0.76 + 20 * Math.exp(-t * 5);
      box(0, H * 0.45, W, H * 0.55, grad(H * 0.45, H, '#00000000', '#040616b0', '#040616ea'));
      if (o.title)
        type(
          o.title,
          X,
          y,
          99,
          '#fff',
          o.font || 'bold 1px "Microsoft YaHei",Arial,sans-serif',
          'center',
          W * 0.82,
        );
      if (o.subtitle)
        type(o.subtitle, X, y + 97, 38, '#fff6dd', '500 1px Arial,sans-serif', 'center', W * 0.82);
      c.restore();
    }
  };

  paint.dispose = () => space?.dispose();
  return paint;
}

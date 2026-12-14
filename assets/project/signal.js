// Separate motion-design example; can be rendered via --scene signal.js.
import { cue, trail, burst, shake, bloom, inkClip, noise } from './fx.js';
const { sin, cos, PI } = Math;
export async function create({ w, h, canvas, ctx: c, seed }) {
  const D = Math.min(w, h),
    orb = canvas(w, h),
    b = orb.getContext('2d'),
    glow = bloom(c, orb, canvas, D * 0.021, 0.91);
  const cx = w / 2,
    cy = h / 2,
    R = D * 0.28;
  const point = (p) => {
    const q = cue(p, 0.02, 0.56),
      a = -PI * 1.23 + q.smooth * PI * 3.4;
    const r = (1 - q.u ** 4) * R;
    return [cx + r * cos(a), cy + r * sin(a)];
  };
  return ({ p }) => {
    const rise = cue(p, 0.01, 0.56),
      wave = cue(p, 0.56, 0.96);
    c.fillStyle = '#09091b';
    c.fillRect(0, 0, w, h);
    c.save();
    shake(c, (p - 0.56) * 4, D * 0.027, seed);
    c.translate(cx, cy);
    c.rotate(p * 0.22);
    for (let i = 0; i < 140; i++) {
      c.rotate((2 * PI) / 140);
      const s = noise(i + seed);
      c.fillStyle = i % 7 ? '#608cff' : '#b5fff9';
      c.globalAlpha = 0.25 + 0.44 * s;
      c.fillRect(0, D * (0.36 + wave.u * s), 0.0015 * D, D * (0.014 + 0.045 * s));
    }
    c.restore();
    b.reset();
    if (p < 0.65) {
      b.globalAlpha = 1 - cue(p, 0.56, 0.65).smooth;
      trail(b, p, point, { length: 0.24, color: '#4065ff', width: D * 0.041, steps: 78 });
      trail(b, p, point, { length: 0.2, color: '#75ffff', width: D * 0.007, steps: 62 });
      b.beginPath();
      b.arc(...point(p), D * (0.016 + 0.014 * rise.smooth), 0, 2 * PI);
      b.fillStyle = '#fff';
      b.fill();
    }
    c.save();
    c.globalAlpha = 1 - wave.u;
    if (wave.active) {
      c.strokeStyle = '#9cfefe';
      c.lineWidth = 0.019 * D * (1 - wave.u);
      c.beginPath();
      c.arc(cx, cy, D * 0.86 * wave.out, 0, PI * 2);
      c.stroke();
    }
    c.restore();
    burst(b, (p - 0.56) * 3.2, cx, cy, {
      speed: D * 1.04,
      gravity: D * 0.13,
      width: D * 0.005,
      seed,
      spread: PI * 2,
      count: 223,
    });
    c.drawImage(orb, 0, 0);
    glow();
    if (p > 0.56) {
      c.save();
      inkClip(c, w, h, cue(p, 0.56, 0.74).smooth, seed);
      c.fillStyle = '#eeffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 ' + D * 0.144 + 'px Arial, sans-serif';
      c.fillText('SIGNAL', cx, cy);
      c.restore();
    }
  };
}

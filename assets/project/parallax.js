// 2.5D: stacked 2D planes moved by a virtual camera (no WebGL needed).
// Re-evaluate every frame so random seeks and sub-frame samples stay deterministic.
import { cue, clamp, noise } from './fx.js';
export function parallax(c, { t, w, h, layers, camera = {} }) {
  const { x = 0, y = 0, zoom = 0, roll = 0 } =
    typeof camera === 'function' ? camera(t) : camera;
  for (const layer of layers) {
    const depth = layer.depth ?? 1;
    const alpha = c.globalAlpha;
    c.save();
    c.globalAlpha = alpha * (layer.alpha ?? 1);
    c.translate(w / 2, h / 2);
    c.rotate(roll * depth);
    c.scale(1 + zoom * depth, 1 + zoom * depth);
    c.translate(-w / 2 - x * depth, -h / 2 - y * depth);
    if (layer.filter) c.filter = typeof layer.filter === 'function' ? layer.filter(t) : layer.filter;
    if (layer.blend) c.globalCompositeOperation = layer.blend;
    layer.draw(c, t, w, h);
    c.restore();
  }
}

// Demo scene for --mode 2.5d. Copy the layer pattern, replace sky/moon/trees.
export function parallaxDemo(o) {
  const { ctx: c, w, h, canvas, seed = 233 } = o,
    D = Math.min(w, h),
    sky = canvas(w, h),
    b = sky.getContext('2d');
  const random = (() => {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
  })();
  const ridge = (y, amp, col, f) => (k, t, W, H) => {
    k.beginPath();
    k.moveTo(-W * 0.16, H);
    for (let i = 0; i <= 220; i++) {
      const u = i / 220,
        n = Math.sin(u * f + t * 0.05) * amp + Math.sin(u * f * 2.7 + 1.7) * amp * 0.35;
      k.lineTo(W * (-0.16 + 1.32 * u), H * y + n * D);
    }
    k.lineTo(W * 1.16, H);
    k.closePath();
    k.fillStyle = col;
    k.fill();
  };
  const g = b.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#081a33');
  g.addColorStop(0.5, '#1f4a72');
  g.addColorStop(0.78, '#e8a06a');
  g.addColorStop(1, '#3b2a46');
  b.fillStyle = g;
  b.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    b.fillStyle = `rgba(255,244,220,${0.25 + 0.6 * random()})`;
    const r = D * (0.0008 + 0.002 * random());
    b.beginPath();
    b.arc(random() * w, random() * h * 0.6, r, 0, Math.PI * 2);
    b.fill();
  }
  const mx = w * 0.72,
    my = h * 0.26,
    R = D * 0.115;
  const halo = b.createRadialGradient(mx, my, R * 0.2, mx, my, R * 4);
  halo.addColorStop(0, 'rgba(255,230,180,0.5)');
  halo.addColorStop(1, 'rgba(255,230,180,0)');
  b.fillStyle = halo;
  b.fillRect(mx - R * 4, my - R * 4, R * 8, R * 8);
  b.fillStyle = '#ffe9c4';
  b.beginPath();
  b.arc(mx, my, R, 0, Math.PI * 2);
  b.fill();
  b.fillStyle = 'rgba(150,120,100,0.22)';
  for (let i = 0; i < 7; i++) {
    b.beginPath();
    b.arc(mx + (random() - 0.5) * R * 1.6, my + (random() - 0.5) * R * 1.6, R * (0.06 + random() * 0.16), 0, Math.PI * 2);
    b.fill();
  }
  const motes = Array.from({ length: 26 }, () => [random(), random(), 0.3 + random()]);
  const layers = [
    { depth: 0.18, draw: (k) => k.drawImage(sky, -w * 0.08, -h * 0.08, w * 1.16, h * 1.16) },
    { depth: 0.36, draw: ridge(0.62, 0.055, '#17334e', 5.2) },
    { depth: 0.55, draw: ridge(0.71, 0.07, '#0f2438', 7.4) },
    { depth: 0.78, draw: ridge(0.82, 0.08, '#081827', 9.8) },
    {
      depth: 1.12,
      filter: 'blur(2px)',
      draw: (k, t, W, H) => {
        k.fillStyle = '#050d17';
        for (let i = 0; i < 9; i++) {
          const x = W * (0.06 + i * 0.115),
            hh = H * (0.08 + noise(i + 3) * 0.1);
          k.beginPath();
          k.moveTo(x - D * 0.035, H + 2);
          k.lineTo(x + D * 0.02, H - hh);
          k.lineTo(x + D * 0.06, H + 2);
          k.closePath();
          k.fill();
        }
      },
    },
    {
      depth: 0.9,
      blend: 'lighter',
      draw: (k, t, W, H) => {
        for (const [a, b, s] of motes) {
          const x = ((a + 0.012 * t * s) % 1) * W,
            y = H * (0.35 + 0.55 * ((b - 0.02 * t * s + 10) % 1));
          k.fillStyle = `rgba(255,210,140,${0.25 + 0.35 * Math.sin(t * 2 + a * 40) ** 2})`;
          k.beginPath();
          k.arc(x, y, D * 0.0035 * s, 0, Math.PI * 2);
          k.fill();
        }
      },
    },
  ];
  return ({ t, p }) => {
    c.fillStyle = '#081a33';
    c.fillRect(0, 0, w, h);
    const pan = (p - 0.5) * D * 0.34;
    parallax(c, {
      t,
      w,
      h,
      layers,
      camera: { x: pan, y: Math.sin(t * 0.4) * D * 0.025, zoom: 0.035 * (p - 0.3), roll: (p - 0.5) * 0.02 },
    });
    const vig = c.createRadialGradient(w / 2, h / 2, D * 0.28, w / 2, h / 2, D * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);
    const title = clamp(cue(p, 0.06, 0.34).out);
    c.save();
    c.globalAlpha = title;
    c.translate(0, (1 - title) * D * 0.02);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff6e6';
    c.font = `600 ${D * 0.075}px "Noto Serif SC", "Songti SC", serif`;
    c.fillText('重 山 之 后', w / 2, h * 0.12);
    c.restore();
  };
}

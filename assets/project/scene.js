// Original demo. Replace the art direction, camera and choreography for each brief.
import { koi } from './koi.js';
import { parallaxDemo } from './parallax.js';
const { PI, sin, cos, max, min, exp } = Math,
  T = 2 * PI;
function stream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export async function create(o) {
  if (o.mode === '2.5d') return parallaxDemo(o);
  const { ctx: c, w, h, canvas, mode, alpha, seed } = o,
    D = min(w, h),
    tall = w / h < 1.55;
  const hero = mode === '2d' ? null : koi(o),
    random = stream(seed);
  const moonX = w * (tall ? 0.44 : 0.62),
    moonY = h * (tall ? 0.4 : 0.39),
    R = min(0.294 * D, w * 0.245, tall ? h * 0.181 : h * 0.32);
  const sky = canvas(w, h),
    b = sky.getContext('2d');
  const ramp = (ctx, y, Y, cols) => {
    const g = ctx.createLinearGradient(0, y, 0, Y);
    cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
    return g;
  };
  function dot(ctx, x, y, r, color, s = r) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, s, 0, 0, T);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function glow(ctx, x, y, r, col) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + 'cc');
    g.addColorStop(0.42, col + '55');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  b.fillStyle = ramp(b, 0, h, ['#041637', '#103a5a', '#488993', '#164f66', '#041931']);
  b.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i++)
    dot(b, random() * w, random() * h * 0.69, D * (0.00025 + 0.00106 * random()), '#cbffffff');
  glow(b, moonX, moonY, R * 1.83, '#85f3f5');
  dot(b, moonX, moonY, R, ramp(b, moonY - R, moonY + R, ['#fffcea', '#f8e7bb', '#ed995b']));
  b.save();
  b.clip();
  for (let i = 0; i < 560; i++) {
    let k = random();
    dot(
      b,
      moonX + (random() - 0.5) * R * 2,
      moonY + (random() - 0.5) * R * 2,
      R * 0.36 * k,
      '#ee975208',
      R * 0.24 * k,
    );
  }
  b.restore();
  for (let i = 1; i <= 3; i++) {
    b.beginPath();
    b.arc(moonX, moonY, R * (1.035 + i * 0.036), 0, T);
    b.strokeStyle = i === 2 ? '#ffdf9bd1' : '#ffdf9b45';
    b.lineWidth = D * 0.001;
    b.stroke();
  }
  function mountain(i, col) {
    const Y = h * (0.46 + i * 0.076),
      x0 = random() * 10;
    b.beginPath();
    b.moveTo(0, h);
    for (let j = 0; j <= 650; j++) {
      const x = j / 650,
        k = x * 14 + x0;
      const noise =
        sin(3.2 * k) * 0.024 + 0.009 * sin(10.2 * k) + 0.017 * random() + 0.005 * sin(83 * k);
      b.lineTo(
        w * x,
        Y - D * (abs2(x) * (0.14 + 0.086 * sin(k) + 0.074 * sin(k * 0.7) + noise) + noise * 0.66),
      );
    }
    b.lineTo(w, h);
    b.fillStyle = ramp(b, Y - D * 0.28, Y, [col, '#407784']);
    b.fill();
  }
  function abs2(x) {
    return (x - 0.54) ** 2 * 4;
  }
  mountain(0, '#24546a');
  mountain(1, '#123953');
  mountain(2, '#082843');
  const sea = h * 0.63;
  b.fillStyle = ramp(b, sea, h, ['#54939b', '#185669', '#092e46', '#04122b']);
  b.fillRect(0, sea, w, h);
  for (let i = 0; i < 13000; i++) {
    const q = random(),
      x = random() * w;
    dot(
      b,
      x,
      sea + q * (h - sea),
      (0.001 + q * 0.012) * D,
      random() < 0.49 ? '#04162b28' : '#87fafa1a',
      D * (0.0003 + 0.00055 * q),
    );
  }
  // A second actor drawn entirely with quadratic and cubic curves.
  function silk(x, y, size, t) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.23 + 0.11 * sin(2 * t));
    c.scale(size / 490, size / 490);
    function path(d, col) {
      const p = new Path2D(d);
      c.fillStyle = col;
      c.fill(p);
      c.strokeStyle = '#ffe4a1';
      c.lineWidth = 1.55;
      c.stroke(p);
    }
    for (let a of [-1, 1]) {
      c.save();
      c.scale(1, a);
      c.rotate(0.13 * sin(t * 4 + a));
      path(
        'M-78 0 C-160 0 -175 130 -341 68 Q-209 88 -163 -23 Q-124 -28 -78 0',
        ramp(c, 0, 99, ['#ee4021', '#ffba4c', '#ffe9ab']),
      );
      for (let j = 0; j < 8; j++) {
        c.beginPath();
        c.moveTo(-96, 0);
        c.bezierCurveTo(-182, j * 6, -171, 122 - j * 10, -318 + j * 9, 71);
        c.strokeStyle = '#fffddc88';
        c.stroke();
      }
      c.restore();
    }
    path(
      'M-137 2 Q45 -153 169 -22 Q196 17 120 45 Q40 76 -137 2',
      ramp(c, -74, 58, ['#de2510', '#ff731b', '#ffda88', '#fff6c1']),
    );
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.arc(-45 + 24 * i + 10 * (j % 2), -37 + 16 * j, 13, PI * 0.65, PI * 1.35);
        c.strokeStyle = '#fff3a4a8';
        c.stroke();
      }
    path('M58 10 Q-32 28 -76 87 Q34 103 78 26', ramp(c, 20, 83, ['#d93714', '#fabb65']));
    dot(c, 133, -17, 12, '#622c16');
    dot(c, 134, -16, 8, '#15132a');
    dot(c, 137, -20, 3, '#fff');
    c.restore();
  }
  const motes = Array.from({ length: 164 }, () => [random(), random(), random()]);
  const shine = Array.from({ length: 415 }, () => [random(), random(), random()]);
  const halo = canvas(max(1, Math.round(w / 5)), max(1, Math.round(h / 5))),
    g = halo.getContext('2d');
  function caption(p) {
    const size = D * (tall ? 0.076 : 0.078),
      X = tall ? w * 0.51 : w * 0.187,
      Y = tall ? h * 0.101 : h * 0.377;
    c.save();
    c.globalAlpha = min(1, 0.27 + p * 6);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + size + 'px KaiTi, STKaiti, "Noto Serif CJK SC", serif';
    c.shadowBlur = 0.024 * D;
    c.shadowColor = '#001c38';
    c.fillStyle = '#ffedb8';
    Array.from('月海来信').forEach((v, i) =>
      c.fillText(v, X + (i - 1.5) * size * 1.09, Y + size * 0.15 * sin(3 * p + i)),
    );
    c.font = '600 ' + size * 0.196 + 'px Georgia, serif';
    c.fillStyle = '#d3f7ef';
    c.fillText('L E T T E R S    F R O M    T H E    T I D E', X, Y + size * 1.05);
    c.restore();
  }
  return ({ t, p }) => {
    const x = w * (tall || alpha ? 0.581 : 0.64) + D * (0.031 * sin(t * 1.12) + 0.058 * (p - 0.5));
    const y = h * (tall ? 0.532 : 0.505) + D * 0.047 * cos(t * 1.45);
    const size = min(D * 0.9, w * (tall ? 0.695 : 0.79)) * (1 + 0.048 * sin(t * 1.21));
    if (!alpha) {
      c.drawImage(sky, 0, 0);
      for (const [a, q, s] of shine) {
        const X =
          moonX + (a - 0.5) * (0.26 + q * 0.45) * D + 0.034 * D * sin(22 * a + 44 * q + t * 1.65);
        const yy = sea + q * (h - sea);
        c.globalAlpha = (1 - q) * (0.43 + 0.42 * sin(21 * a + t * 2.8 + q * 66));
        dot(c, X, yy, D * (0.002 + 0.055 * q * s), '#ffe5a0', D * 0.0014);
      }
      c.globalAlpha = 1;
      for (let j = 0; j < 6; j++) {
        let a = (t * 0.45 + j / 6) % 1;
        c.strokeStyle = 'rgba(153,243,237,' + 0.6 * (1 - a) + ')';
        c.lineWidth = (1.9 - a) * D * 0.0014;
        c.beginPath();
        c.ellipse(x - D * 0.04, h * 0.768, D * (0.05 + 0.58 * a), D * (0.011 + 0.113 * a), 0, 0, T);
        c.stroke();
      }
    }
    if (mode !== '3d' && !alpha) {
      for (let j = 0; j < 10; j++) {
        c.beginPath();
        for (let i = 0; i < 100; i++) {
          const u = i * 0.0101,
            k = t * 2.94 - u * 9.8;
          c.lineTo(
            x - 0.085 * size - size * 0.85 * u,
            y +
              0.105 * size * (sin(k + j * 0.098) * u + 0.33 * cos(k * 0.8)) +
              size * u * u * (j * 0.016 - 0.034),
          );
        }
        c.strokeStyle = j % 3 ? '#ffb43e95' : '#f9efd0a5';
        c.lineWidth = D * (j % 3 ? 0.001 : 0.0025);
        c.stroke();
      }
    }
    if (hero) {
      const fish = hero(t, p, x, y, size);
      if (mode === 'hybrid' && !alpha) {
        g.clearRect(0, 0, halo.width, halo.height);
        g.drawImage(fish, 0, 0, halo.width, halo.height);
        c.save();
        c.globalCompositeOperation = 'screen';
        c.filter = 'blur(' + Math.max(2, 0.022 * D) + 'px)';
        c.globalAlpha = 0.74;
        c.drawImage(halo, 0, 0, w, h);
        c.restore();
      }
      c.drawImage(fish, 0, 0);
    } else silk(x, y, size, t);
    if (mode !== '3d' && !alpha) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [a, b, k] of motes) {
        const xx = ((a + 0.017 * t * k) % 1) * w,
          yy = ((1.9 + b + Math.floor(t) - 0.049 * t * (0.2 + k)) % 1) * h;
        c.globalAlpha = 0.4 + 0.35 * sin(4 * t + a * 79);
        dot(c, xx, yy, D * (0.00064 + k * 0.0024), '#ffca50');
        if (k > 0.7) glow(c, xx, yy, D * 0.012, '#ef8824');
      }
      c.restore();
      caption(p);
    }
  };
}
